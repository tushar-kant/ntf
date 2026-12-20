import crypto from "node:crypto";
import { connectToDatabase } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AppError, ErrorCodes } from "@/lib/errors";
import { getCreditPackById } from "@/lib/plans";
import { PaymentOrderModel } from "@/models/PaymentOrder";
import { UserModel } from "@/models/User";
import { grantPurchasedCredits } from "@/services/wallet.service";

function generateOrderId(): string {
  const ts = Date.now().toString();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `NB${ts}${rand}`;
}

function getGatewayConfig(): {
  paymentUrl: string;
  apiSecret: string;
  appUrl: string;
  webhookSecret?: string;
} {
  const env = getServerEnv();
  if (!env.PAYMENT_URL || !env.PAYMENT_API_SCT) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      "Payment gateway is not configured.",
      503
    );
  }
  return {
    paymentUrl: env.PAYMENT_URL.replace(/\/+$/, ""),
    apiSecret: env.PAYMENT_API_SCT,
    appUrl: env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, ""),
    webhookSecret: env.PAYMENT_WEBHOOK_SECRET || undefined,
  };
}

function timingSafeSecretEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function amountsMatchInPaise(actualInr: number, expectedInr: number): boolean {
  if (!Number.isFinite(actualInr) || !Number.isFinite(expectedInr) || actualInr <= 0) {
    return false;
  }
  return Math.round(actualInr * 100) === Math.round(expectedInr * 100);
}

export async function createCreditPackOrder(userId: string, packId: string) {
  await connectToDatabase();

  const pack = getCreditPackById(packId);
  if (!pack) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Invalid credit pack selected.", 400);
  }

  const user = await UserModel.findById(userId).lean();
  if (!user) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Account not found.", 404);
  }

  const { paymentUrl, apiSecret, appUrl, webhookSecret } = getGatewayConfig();
  const orderId = generateOrderId();
  const webhookUrl = webhookSecret
    ? `${appUrl}/api/webhooks/payment?secret=${encodeURIComponent(webhookSecret)}`
    : `${appUrl}/api/webhooks/payment`;

  const formData = new URLSearchParams();
  formData.append("customer_mobile", user.phone || user.email);
  formData.append("user_token", apiSecret);
  formData.append("amount", pack.priceInr.toString());
  formData.append("order_id", orderId);
  formData.append("redirect_url", `${appUrl}/dashboard/billing?orderId=${orderId}`);
  formData.append("webhook_url", webhookUrl);
  formData.append("remark1", `notifybuff-${userId}`);
  formData.append("remark2", `credits-${pack.id}`);

  const response = await fetch(`${paymentUrl}/api/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      "Payment gateway returned an unexpected error.",
      502
    );
  }

  const data = (await response.json()) as {
    status?: boolean;
    message?: string;
    result?: { payment_url?: string };
  };

  if (!data?.status || !data?.result?.payment_url) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      data?.message || "Unable to create payment order with gateway.",
      502
    );
  }

  await PaymentOrderModel.create({
    orderId,
    userId: user._id,
    packId: pack.id,
    amountInr: pack.priceInr,
    creditsToGrant: pack.credits,
    status: "pending",
  });

  return {
    orderId,
    paymentUrl: data.result.payment_url,
    pack,
  };
}

async function queryGatewayOrderStatus(orderId: string) {
  const { paymentUrl, apiSecret } = getGatewayConfig();
  const formData = new URLSearchParams();
  formData.append("user_token", apiSecret);
  formData.append("order_id", orderId);

  const response = await fetch(`${paymentUrl}/api/check-order-status`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      "Unable to reach payment gateway for verification.",
      502
    );
  }

  const data = (await response.json()) as {
    status?: boolean;
    result?: { txnStatus?: string; amount?: string | number; orderId?: string };
  };

  const gatewayStatus = String(data?.result?.txnStatus || "").toUpperCase();
  const isSuccess =
    data?.status === true &&
    (gatewayStatus === "COMPLETED" || gatewayStatus === "SUCCESS");
  const isFailed =
    gatewayStatus === "FAILED" ||
    gatewayStatus === "FAILURE" ||
    gatewayStatus === "TXN_FAILURE" ||
    gatewayStatus === "CANCELLED";

  return {
    isSuccess,
    isFailed,
    gatewayStatus: gatewayStatus || "PENDING",
    verifiedAmount: Number(data?.result?.amount || 0),
  };
}

export async function checkAndFinalizeOrderForUser(userId: string, orderId: string) {
  if (!/^[A-Z0-9_-]{8,40}$/i.test(orderId)) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Invalid order ID format.", 400);
  }

  await connectToDatabase();

  const order = await PaymentOrderModel.findOne({ orderId, userId });
  if (!order) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Payment order not found.", 404);
  }

  if (order.status === "success") {
    return {
      status: "success" as const,
      orderId: order.orderId,
      creditsGranted: order.creditsToGrant,
      amountInr: order.amountInr,
    };
  }

  if (order.status === "failed") {
    return {
      status: "failed" as const,
      orderId: order.orderId,
      creditsGranted: 0,
      amountInr: order.amountInr,
    };
  }

  const canonicalPack = getCreditPackById(order.packId);
  const expectedAmountInr = canonicalPack?.priceInr ?? order.amountInr;
  const creditsToGrant = canonicalPack?.credits ?? order.creditsToGrant;

  const gateway = await queryGatewayOrderStatus(orderId);

  if (gateway.isSuccess) {
    if (!amountsMatchInPaise(gateway.verifiedAmount, expectedAmountInr)) {
      await PaymentOrderModel.updateOne(
        { _id: order._id, status: "pending" },
        {
          $set: {
            status: "failed",
            gatewayStatus: "AMOUNT_MISMATCH",
            verifiedAmountInr: gateway.verifiedAmount,
          },
        }
      );
      throw new AppError(
        ErrorCodes.CONFLICT,
        "Payment amount mismatch detected. Order marked failed for security.",
        409
      );
    }

    const locked = await PaymentOrderModel.findOneAndUpdate(
      { _id: order._id, status: "pending" },
      {
        $set: {
          status: "success",
          gatewayStatus: gateway.gatewayStatus,
          verifiedAmountInr: gateway.verifiedAmount,
        },
      },
      { returnDocument: "after" }
    );

    if (locked) {
      await grantPurchasedCredits({
        userId: order.userId.toString(),
        credits: creditsToGrant,
        orderId: order.orderId,
        description: `Purchased ${creditsToGrant.toLocaleString("en-IN")} credits (₹${expectedAmountInr})`,
      });
    }

    return {
      status: "success" as const,
      orderId: order.orderId,
      creditsGranted: creditsToGrant,
      amountInr: expectedAmountInr,
    };
  }

  if (gateway.isFailed && order.status === "pending") {
    await PaymentOrderModel.updateOne(
      { _id: order._id, status: "pending" },
      { $set: { status: "failed", gatewayStatus: gateway.gatewayStatus } }
    );
    return {
      status: "failed" as const,
      orderId: order.orderId,
      creditsGranted: 0,
      amountInr: order.amountInr,
    };
  }

  return {
    status: "pending" as const,
    orderId: order.orderId,
    creditsGranted: 0,
    amountInr: order.amountInr,
  };
}

export async function processPaymentWebhook(input: {
  orderId: string;
  webhookSecret?: string | null;
}) {
  const { PAYMENT_WEBHOOK_SECRET } = getServerEnv();
  if (
    PAYMENT_WEBHOOK_SECRET &&
    (!input.webhookSecret || !timingSafeSecretEqual(input.webhookSecret, PAYMENT_WEBHOOK_SECRET))
  ) {
    throw new AppError(ErrorCodes.UNAUTHORIZED, "Invalid webhook secret.", 401);
  }

  if (!/^[A-Z0-9_-]{8,40}$/i.test(input.orderId)) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Invalid order ID format.", 400);
  }

  await connectToDatabase();
  const order = await PaymentOrderModel.findOne({ orderId: input.orderId });
  if (!order) {
    return { processed: false, status: "ignored" as const };
  }

  if (order.status === "success") {
    return { processed: true, status: "already_processed" as const };
  }

  if (order.status === "failed") {
    return { processed: false, status: "already_failed" as const };
  }

  const canonicalPack = getCreditPackById(order.packId);
  const expectedAmountInr = canonicalPack?.priceInr ?? order.amountInr;
  const creditsToGrant = canonicalPack?.credits ?? order.creditsToGrant;

  const gateway = await queryGatewayOrderStatus(order.orderId);
  if (!gateway.isSuccess) {
    if (gateway.isFailed && order.status === "pending") {
      await PaymentOrderModel.updateOne(
        { _id: order._id, status: "pending" },
        { $set: { status: "failed", gatewayStatus: gateway.gatewayStatus } }
      );
    }
    return { processed: false, status: "not_completed" as const };
  }

  if (!amountsMatchInPaise(gateway.verifiedAmount, expectedAmountInr)) {
    await PaymentOrderModel.updateOne(
      { _id: order._id, status: "pending" },
      {
        $set: {
          status: "failed",
          gatewayStatus: "AMOUNT_MISMATCH",
          verifiedAmountInr: gateway.verifiedAmount,
        },
      }
    );
    throw new AppError(ErrorCodes.CONFLICT, "Verified amount mismatch.", 409);
  }

  const locked = await PaymentOrderModel.findOneAndUpdate(
    { _id: order._id, status: "pending" },
    {
      $set: {
        status: "success",
        gatewayStatus: gateway.gatewayStatus,
        verifiedAmountInr: gateway.verifiedAmount,
      },
    },
    { returnDocument: "after" }
  );

  if (locked) {
    await grantPurchasedCredits({
      userId: order.userId.toString(),
      credits: creditsToGrant,
      orderId: order.orderId,
      description: `Purchased ${creditsToGrant.toLocaleString("en-IN")} credits (₹${expectedAmountInr})`,
    });
  }

  return { processed: true, status: "credited" as const };
}
