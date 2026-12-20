import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { recordSdkDiagnostic } from "@/services/developer.service";

const diagnosticSchema = z.object({
  publicProjectId: z.string().trim().min(3).max(64),
  errorCode: z.string().trim().min(1).max(60),
  detail: z.string().trim().min(1).max(400),
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    enforceRateLimit(`sdk-diag:${ip}`, { limit: 30, windowMs: 60_000 });
    const body = await req.json();
    const input = parseWithSchema(diagnosticSchema, body);
    const result = await recordSdkDiagnostic(input);
    const res = apiSuccess(result, "Diagnostic logged");
    Object.entries(corsHeaders).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (error) {
    const res = handleApiError(error);
    Object.entries(corsHeaders).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }
}
