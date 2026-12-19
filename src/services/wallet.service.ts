import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { FREE_MONTHLY_CREDITS } from "@/lib/plans";
import {
  CreditLedgerEntryModel,
  type CreditFeature,
  type ICreditLedgerEntry,
} from "@/models/CreditLedgerEntry";
import { UserModel } from "@/models/User";

export function getMonthStartUtc(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0));
}

export function getNextMonthStartUtc(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1, 0, 0, 0, 0));
}

export function formatYearMonthUtc(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Ensures the user's monthly free credits are renewed on the 1st of the UTC month.
 * Purchased (`paidCredits`) are preserved across monthly resets.
 */
export async function ensureMonthlyFreeCredits(userId: string): Promise<void> {
  await connectToDatabase();
  const now = new Date();
  const monthStart = getMonthStartUtc(now);
  const yearMonth = formatYearMonthUtc(now);

  const updated = await UserModel.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { freeCreditsResetAt: { $lt: monthStart } },
        { freeCreditsResetAt: { $exists: false } },
      ],
    },
    {
      $set: {
        freeCredits: FREE_MONTHLY_CREDITS,
        freeCreditsResetAt: now,
      },
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    return;
  }

  const idempotencyKey = `monthly_grant:${userId}:${yearMonth}`;
  const totalAfter = updated.freeCredits + updated.paidCredits;

  await CreditLedgerEntryModel.updateOne(
    { idempotencyKey },
    {
      $setOnInsert: {
        userId: updated._id,
        type: "monthly_grant",
        amount: FREE_MONTHLY_CREDITS,
        balanceBefore: updated.paidCredits,
        balanceAfter: totalAfter,
        feature: "monthly_allowance",
        referenceId: yearMonth,
        idempotencyKey,
        description: `Monthly free credit renewal (${yearMonth})`,
      },
    },
    { upsert: true }
  );
}

export interface WalletSummary {
  freeCredits: number;
  paidCredits: number;
  totalCredits: number;
  lifetimeCreditsPurchased: number;
  lifetimeCreditsUsed: number;
  nextResetAt: string;
  recentLedger: Array<{
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    feature: string;
    referenceId: string;
    description: string;
    createdAt: string;
  }>;
}

export async function getWalletSummary(userId: string): Promise<WalletSummary> {
  await connectToDatabase();
  await ensureMonthlyFreeCredits(userId);

  const user = await UserModel.findById(userId).lean();
  if (!user) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Account not found.", 404);
  }

  const ledger = await CreditLedgerEntryModel.find({ userId: user._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean<ICreditLedgerEntry[]>();

  const freeCredits = user.freeCredits ?? 0;
  const paidCredits = user.paidCredits ?? 0;

  return {
    freeCredits,
    paidCredits,
    totalCredits: freeCredits + paidCredits,
    lifetimeCreditsPurchased: user.lifetimeCreditsPurchased ?? 0,
    lifetimeCreditsUsed: user.lifetimeCreditsUsed ?? 0,
    nextResetAt: getNextMonthStartUtc().toISOString(),
    recentLedger: ledger.map((entry) => ({
      id: entry._id.toString(),
      type: entry.type,
      amount: entry.amount,
      balanceAfter: entry.balanceAfter,
      feature: entry.feature,
      referenceId: entry.referenceId,
      description: entry.description,
      createdAt: entry.createdAt.toISOString(),
    })),
  };
}

/**
 * Atomically grants purchased credits to a user's wallet using an idempotency key.
 */
export async function grantPurchasedCredits(params: {
  userId: string;
  credits: number;
  orderId: string;
  description: string;
}): Promise<{ totalCredits: number; alreadyGranted: boolean }> {
  await connectToDatabase();
  const { userId, credits, orderId, description } = params;
  const idempotencyKey = `purchase:${orderId}`;

  const existing = await CreditLedgerEntryModel.findOne({ idempotencyKey }).lean();
  if (existing) {
    const user = await UserModel.findById(userId).lean();
    return {
      totalCredits: user ? user.freeCredits + user.paidCredits : existing.balanceAfter,
      alreadyGranted: true,
    };
  }

  const updatedUser = await UserModel.findByIdAndUpdate(
    userId,
    {
      $inc: {
        paidCredits: credits,
        lifetimeCreditsPurchased: credits,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedUser) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Account not found.", 404);
  }

  const balanceAfter = updatedUser.freeCredits + updatedUser.paidCredits;
  const balanceBefore = Math.max(0, balanceAfter - credits);

  await CreditLedgerEntryModel.updateOne(
    { idempotencyKey },
    {
      $setOnInsert: {
        userId: updatedUser._id,
        type: "purchase",
        amount: credits,
        balanceBefore,
        balanceAfter,
        feature: "credit_pack",
        referenceId: orderId,
        idempotencyKey,
        description,
      },
    },
    { upsert: true }
  );

  return {
    totalCredits: balanceAfter,
    alreadyGranted: false,
  };
}

/**
 * Atomically deducts credits from the user's wallet (freeCredits first, then paidCredits).
 */
export async function deductCredits(params: {
  userId: string;
  credits: number;
  feature: CreditFeature;
  referenceId: string;
  description: string;
  projectId?: string;
  campaignId?: string;
}): Promise<{ totalCredits: number }> {
  await connectToDatabase();
  const { userId, credits, feature, referenceId, description, projectId, campaignId } = params;

  if (credits <= 0) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Credit amount must be positive.", 400);
  }

  await ensureMonthlyFreeCredits(userId);
  const idempotencyKey = `debit:${feature}:${referenceId}`;

  const existing = await CreditLedgerEntryModel.findOne({ idempotencyKey }).lean();
  if (existing) {
    const user = await UserModel.findById(userId).lean();
    return { totalCredits: user ? user.freeCredits + user.paidCredits : existing.balanceAfter };
  }

  const updatedUser = await UserModel.findOneAndUpdate(
    {
      _id: userId,
      $expr: {
        $gte: [{ $add: ["$freeCredits", "$paidCredits"] }, credits],
      },
    },
    [
      {
        $set: {
          _deductFree: { $min: ["$freeCredits", credits] },
        },
      },
      {
        $set: {
          _deductPaid: { $subtract: [credits, "$_deductFree"] },
        },
      },
      {
        $set: {
          freeCredits: { $subtract: ["$freeCredits", "$_deductFree"] },
          paidCredits: { $subtract: ["$paidCredits", "$_deductPaid"] },
          lifetimeCreditsUsed: { $add: ["$lifetimeCreditsUsed", credits] },
        },
      },
      {
        $unset: ["_deductFree", "_deductPaid"],
      },
    ],
    { returnDocument: "after", updatePipeline: true }
  );

  if (!updatedUser) {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      "Insufficient credits. Please top up your credit wallet.",
      402
    );
  }

  const balanceAfter = updatedUser.freeCredits + updatedUser.paidCredits;

  await CreditLedgerEntryModel.create({
    userId: updatedUser._id,
    projectId: projectId ? new mongoose.Types.ObjectId(projectId) : undefined,
    campaignId: campaignId ? new mongoose.Types.ObjectId(campaignId) : undefined,
    type: "debit",
    amount: -credits,
    balanceBefore: balanceAfter + credits,
    balanceAfter,
    feature,
    referenceId,
    idempotencyKey,
    description,
  });

  return { totalCredits: balanceAfter };
}

/**
 * Refunds unused/failed/cancelled credits back to the user's wallet.
 */
export async function refundCredits(params: {
  userId: string;
  credits: number;
  feature: CreditFeature;
  referenceId: string;
  description: string;
  projectId?: string;
  campaignId?: string;
}): Promise<{ totalCredits: number }> {
  await connectToDatabase();
  const { userId, credits, feature, referenceId, description, projectId, campaignId } = params;

  if (credits <= 0) {
    const user = await UserModel.findById(userId).lean();
    return { totalCredits: user ? user.freeCredits + user.paidCredits : 0 };
  }

  const idempotencyKey = `refund:${feature}:${referenceId}`;
  const existing = await CreditLedgerEntryModel.findOne({ idempotencyKey }).lean();
  if (existing) {
    const user = await UserModel.findById(userId).lean();
    return { totalCredits: user ? user.freeCredits + user.paidCredits : existing.balanceAfter };
  }

  const updatedUser = await UserModel.findByIdAndUpdate(
    userId,
    {
      $inc: {
        paidCredits: credits,
        lifetimeCreditsUsed: -credits,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedUser) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Account not found.", 404);
  }

  const balanceAfter = updatedUser.freeCredits + updatedUser.paidCredits;

  await CreditLedgerEntryModel.create({
    userId: updatedUser._id,
    projectId: projectId ? new mongoose.Types.ObjectId(projectId) : undefined,
    campaignId: campaignId ? new mongoose.Types.ObjectId(campaignId) : undefined,
    type: "refund",
    amount: credits,
    balanceBefore: Math.max(0, balanceAfter - credits),
    balanceAfter,
    feature,
    referenceId,
    idempotencyKey,
    description,
  });

  return { totalCredits: balanceAfter };
}

/**
 * Allows an admin to grant or deduct credits with a full audit ledger entry.
 */
export async function adminAdjustCredits(params: {
  targetUserId: string;
  adminUserId: string;
  deltaCredits: number;
  reason: string;
}): Promise<{ totalCredits: number }> {
  await connectToDatabase();
  const { targetUserId, adminUserId, deltaCredits, reason } = params;

  if (!Number.isInteger(deltaCredits) || deltaCredits === 0) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "Credit adjustment must be a non-zero whole number.",
      400
    );
  }

  const user = await UserModel.findById(targetUserId);
  if (!user) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Target user not found.", 404);
  }

  const currentPaid = user.paidCredits ?? 0;
  const currentFree = user.freeCredits ?? 0;
  const nextPaid = Math.max(0, currentPaid + deltaCredits);
  const actualDelta = nextPaid - currentPaid;

  user.paidCredits = nextPaid;
  await user.save();

  const balanceBefore = currentFree + currentPaid;
  const balanceAfter = currentFree + nextPaid;
  const refId = `adm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  await CreditLedgerEntryModel.create({
    userId: user._id,
    type: "admin_adjustment",
    amount: actualDelta,
    balanceBefore,
    balanceAfter,
    feature: "admin",
    referenceId: refId,
    idempotencyKey: `admin:${adminUserId}:${refId}`,
    description: reason.trim() || "Admin credit adjustment",
  });

  return { totalCredits: balanceAfter };
}
