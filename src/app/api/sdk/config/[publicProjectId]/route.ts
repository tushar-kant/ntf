import { NextResponse } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { getPublicSdkConfig } from "@/services/subscription.service";

function corsHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}

export async function GET(
  req: Request,
  context: { params: Promise<{ publicProjectId: string }> }
) {
  const origin = req.headers.get("origin");
  try {
    enforceRateLimit(`sdk-config:${getClientIp(req)}`, {
      limit: 120,
      windowMs: 60_000,
    });
    const { publicProjectId } = await context.params;
    const config = await getPublicSdkConfig(publicProjectId, origin);
    const res = apiSuccess(config, "SDK configuration retrieved");
    Object.entries(corsHeaders(origin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (error) {
    const res = handleApiError(error);
    Object.entries(corsHeaders(origin)).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }
}
