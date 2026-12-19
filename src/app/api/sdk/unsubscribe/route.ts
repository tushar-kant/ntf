import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { unsubscribePushSubscription } from "@/services/subscription.service";

const unsubscribeSchema = z.object({
  publicProjectId: z.string().trim().min(4),
  origin: z.string().url().optional(),
  endpoint: z.string().url(),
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
    enforceRateLimit(`sdk-unsubscribe:${getClientIp(req)}`, {
      limit: 60,
      windowMs: 60_000,
    });
    const body = await req.json();
    const input = parseWithSchema(unsubscribeSchema, body);
    const result = await unsubscribePushSubscription({
      publicProjectId: input.publicProjectId,
      origin: headerOrigin || input.origin || "",
      endpoint: input.endpoint,
    });

    const res = apiSuccess(result, "Unsubscribed");
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (error) {
    const res = handleApiError(error);
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }
}
