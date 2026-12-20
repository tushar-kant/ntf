import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { recordSdkClick } from "@/services/subscription.service";

const clickSchema = z.object({
  publicProjectId: z.string().trim().min(4),
  campaignId: z.string().trim().min(12),
  endpoint: z.string().url().optional(),
  eventType: z.enum(["impression", "click", "dismiss"]).default("click"),
  action: z.string().trim().max(64).optional(),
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
    enforceRateLimit(`sdk-click:${clientIp}`, {
      limit: 120,
      windowMs: 60_000,
    });
    const body = await req.json();
    const input = parseWithSchema(clickSchema, body);
    const result = await recordSdkClick({
      ...input,
      ipAddress: clientIp !== "unknown" ? clientIp : undefined,
    });

    const res = apiSuccess(result, "Event recorded");
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (error) {
    const res = handleApiError(error);
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }
}
