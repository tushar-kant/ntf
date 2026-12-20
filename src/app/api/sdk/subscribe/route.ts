import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { registerPushSubscription } from "@/services/subscription.service";

const subscribeSchema = z.object({
  publicProjectId: z.string().trim().min(4),
  origin: z.string().url().optional(),
  deviceId: z.string().trim().min(8).max(128).optional(),
  timezone: z.string().trim().max(64).optional(),
  subscription: z.object({
    endpoint: z.string().url(),
    keys: z.object({
      p256dh: z.string().min(10),
      auth: z.string().min(10),
    }),
  }),
});

function corsHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}

export async function POST(req: Request) {
  const headerOrigin = req.headers.get("origin");
  try {
    const clientIp = getClientIp(req);
    enforceRateLimit(`sdk-subscribe:${clientIp}`, {
      limit: 60,
      windowMs: 60_000,
    });
    const body = await req.json();
    const input = parseWithSchema(subscribeSchema, body);
    const effectiveOrigin = headerOrigin || input.origin || "";
    const result = await registerPushSubscription({
      publicProjectId: input.publicProjectId,
      origin: effectiveOrigin,
      deviceId: input.deviceId,
      ipAddress: clientIp !== "unknown" ? clientIp : undefined,
      endpoint: input.subscription.endpoint,
      keys: input.subscription.keys,
      userAgent: req.headers.get("user-agent") || undefined,
      timezone: input.timezone,
    });

    const res = apiSuccess(result, "Subscription saved", 201);
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (error) {
    const res = handleApiError(error);
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }
}
