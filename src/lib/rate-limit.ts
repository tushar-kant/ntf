import { AppError, ErrorCodes } from "@/lib/errors";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

/**
 * Simple in-memory sliding-window rate limiter for MVP public endpoints.
 * Throws AppError(RATE_LIMITED, 429) when the limit is exceeded.
 */
export function enforceRateLimit(
  key: string,
  options: { limit: number; windowMs: number }
): void {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return;
  }

  if (existing.count >= options.limit) {
    throw new AppError(
      ErrorCodes.RATE_LIMITED,
      "Too many requests. Please try again shortly.",
      429
    );
  }

  existing.count += 1;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") || "unknown";
}
