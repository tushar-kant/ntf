import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { recordWidgetFunnelEvent } from "@/services/subscription.service";

const widgetEventSchema = z.object({
  publicProjectId: z.string().trim().min(4),
  eventType: z.enum(["impression", "accepted", "rejected", "dismissed"]),
  widgetStyle: z.enum(["bell", "banner", "card"]).default("bell"),
  deviceId: z.string().trim().min(8).max(128).optional(),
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
    enforceRateLimit(`sdk-widget-event:${getClientIp(req)}`, {
      limit: 120,
      windowMs: 60_000,
    });
    const body = await req.json();
    const input = parseWithSchema(widgetEventSchema, body);
    const result = await recordWidgetFunnelEvent(input);

    const res = apiSuccess(result, "Widget event recorded");
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (error) {
    const res = handleApiError(error);
    Object.entries(corsHeaders(headerOrigin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }
}
