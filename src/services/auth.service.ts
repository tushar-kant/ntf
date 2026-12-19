import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { connectToDatabase } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AppError, ErrorCodes } from "@/lib/errors";
import { FREE_MONTHLY_CREDITS } from "@/lib/plans";
import { CreditLedgerEntryModel } from "@/models/CreditLedgerEntry";
import { UserModel } from "@/models/User";
import { ensureMonthlyFreeCredits, formatYearMonthUtc } from "@/services/wallet.service";
import type { UserRole } from "@/types";

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs")
);

export const SESSION_COOKIE_NAME = "nb_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
}

function getJwtSecretBytes(): Uint8Array {
  const { AUTH_SECRET, NODE_ENV } = getServerEnv();
  if (!AUTH_SECRET) {
    if (NODE_ENV === "production") {
      throw new AppError(
        ErrorCodes.INTERNAL_ERROR,
        "Authentication secret is not configured.",
        500
      );
    }
    return new TextEncoder().encode("notifybuff-dev-insecure-fallback-secret-change-me");
  }
  return new TextEncoder().encode(AUTH_SECRET);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecretBytes());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") {
      return null;
    }
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role as UserRole,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: getServerEnv().NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export async function requireAuth(): Promise<{
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AppError(ErrorCodes.UNAUTHORIZED, "Authentication required.", 401);
  }

  await connectToDatabase();
  const user = await UserModel.findById(session.userId).lean();
  if (!user) {
    throw new AppError(ErrorCodes.UNAUTHORIZED, "Session is invalid.", 401);
  }

  if (user.status === "suspended") {
    throw new AppError(ErrorCodes.FORBIDDEN, "Your account is suspended.", 403);
  }

  return {
    userId: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Enforces server-side admin authorization on every admin route and API.
 */
export async function requireAdmin() {
  const auth = await requireAuth();
  if (auth.role !== "admin") {
    throw new AppError(ErrorCodes.FORBIDDEN, "Admin access required.", 403);
  }
  return auth;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  await connectToDatabase();
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await UserModel.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError(
      ErrorCodes.CONFLICT,
      "An account with this email already exists.",
      409
    );
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date();
  const yearMonth = formatYearMonthUtc(now);

  const user = await UserModel.create({
    name: input.name.trim(),
    email: normalizedEmail,
    phone: input.phone?.trim() || undefined,
    authProvider: "email",
    passwordHash,
    role: "user",
    status: "active",
    freeCredits: FREE_MONTHLY_CREDITS,
    freeCreditsResetAt: now,
    paidCredits: 0,
    lifetimeCreditsPurchased: 0,
    lifetimeCreditsUsed: 0,
  });

  await CreditLedgerEntryModel.create({
    userId: user._id,
    type: "monthly_grant",
    amount: FREE_MONTHLY_CREDITS,
    balanceBefore: 0,
    balanceAfter: FREE_MONTHLY_CREDITS,
    feature: "monthly_allowance",
    referenceId: yearMonth,
    idempotencyKey: `monthly_grant:${user._id.toString()}:${yearMonth}`,
    description: `Initial monthly free credit allowance (${yearMonth})`,
  });

  const token = await createSessionToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  });
  await setSessionCookie(token);

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    freeCredits: user.freeCredits,
    paidCredits: user.paidCredits,
  };
}

export async function loginWithGoogle(input: {
  credential: string;
  phone?: string;
}) {
  const { GOOGLE_CLIENT_ID } = getServerEnv();
  if (!GOOGLE_CLIENT_ID) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      "Google login is not configured.",
      503
    );
  }

  let payload: {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };

  try {
    const verified = await jwtVerify(input.credential, GOOGLE_JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: GOOGLE_CLIENT_ID,
    });
    payload = verified.payload as typeof payload;
  } catch {
    throw new AppError(
      ErrorCodes.UNAUTHORIZED,
      "Google sign-in token is invalid or expired.",
      401
    );
  }

  if (!payload.sub || !payload.email || !payload.email_verified) {
    throw new AppError(
      ErrorCodes.UNAUTHORIZED,
      "Google account email must be verified.",
      401
    );
  }

  await connectToDatabase();
  const normalizedEmail = payload.email.trim().toLowerCase();
  const now = new Date();

  let user = await UserModel.findOne({
    $or: [{ googleId: payload.sub }, { email: normalizedEmail }],
  });

  if (!user) {
    const yearMonth = formatYearMonthUtc(now);
    user = await UserModel.create({
      name: (payload.name || normalizedEmail.split("@")[0]).trim().slice(0, 80),
      email: normalizedEmail,
      phone: input.phone?.trim() || undefined,
      googleId: payload.sub,
      authProvider: "google",
      role: "user",
      status: "active",
      emailVerifiedAt: now,
      freeCredits: FREE_MONTHLY_CREDITS,
      freeCreditsResetAt: now,
      paidCredits: 0,
      lifetimeCreditsPurchased: 0,
      lifetimeCreditsUsed: 0,
    });

    await CreditLedgerEntryModel.create({
      userId: user._id,
      type: "monthly_grant",
      amount: FREE_MONTHLY_CREDITS,
      balanceBefore: 0,
      balanceAfter: FREE_MONTHLY_CREDITS,
      feature: "monthly_allowance",
      referenceId: yearMonth,
      idempotencyKey: `monthly_grant:${user._id.toString()}:${yearMonth}`,
      description: `Initial monthly free credit allowance (${yearMonth})`,
    });
  } else {
    if (user.status === "suspended") {
      throw new AppError(ErrorCodes.FORBIDDEN, "Your account is suspended.", 403);
    }

    const updates: Record<string, unknown> = {};
    if (!user.googleId) updates.googleId = payload.sub;
    if (!user.emailVerifiedAt) updates.emailVerifiedAt = now;
    if (input.phone?.trim() && !user.phone) updates.phone = input.phone.trim();

    if (Object.keys(updates).length > 0) {
      await UserModel.updateOne({ _id: user._id }, { $set: updates });
    }

    await ensureMonthlyFreeCredits(user._id.toString());
  }

  const token = await createSessionToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  });
  await setSessionCookie(token);

  const refreshed = await UserModel.findById(user._id).lean();
  return {
    id: user._id.toString(),
    name: refreshed?.name ?? user.name,
    email: user.email,
    phone: refreshed?.phone ?? user.phone,
    role: user.role,
    freeCredits: refreshed?.freeCredits ?? user.freeCredits,
    paidCredits: refreshed?.paidCredits ?? user.paidCredits,
  };
}

export async function updateUserProfile(
  userId: string,
  input: { name?: string; phone?: string }
) {
  await connectToDatabase();
  const updated = await UserModel.findByIdAndUpdate(
    userId,
    {
      $set: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.phone !== undefined ? { phone: input.phone.trim() || undefined } : {}),
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Account not found.", 404);
  }

  return {
    id: updated._id.toString(),
    name: updated.name,
    email: updated.email,
    phone: updated.phone || "",
  };
}

export async function loginUser(input: { email: string; password: string }) {
  await connectToDatabase();
  const normalizedEmail = input.email.trim().toLowerCase();

  const user = await UserModel.findOne({ email: normalizedEmail }).select("+passwordHash");
  if (!user || !user.passwordHash) {
    throw new AppError(ErrorCodes.UNAUTHORIZED, "Invalid email or password.", 401);
  }

  const isValid = await verifyPassword(input.password, user.passwordHash);
  if (!isValid) {
    throw new AppError(ErrorCodes.UNAUTHORIZED, "Invalid email or password.", 401);
  }

  if (user.status === "suspended") {
    throw new AppError(ErrorCodes.FORBIDDEN, "Your account is suspended.", 403);
  }

  await ensureMonthlyFreeCredits(user._id.toString());

  const token = await createSessionToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  });
  await setSessionCookie(token);

  const refreshed = await UserModel.findById(user._id).lean();

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    freeCredits: refreshed?.freeCredits ?? user.freeCredits,
    paidCredits: refreshed?.paidCredits ?? user.paidCredits,
  };
}
