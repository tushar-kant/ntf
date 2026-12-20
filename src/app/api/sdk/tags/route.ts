import { after } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validation";
import { updateSubscriberTags } from "@/services/automation.service";
import { runWorkerBatch } from "@/services/worker.service";

const tagsSchema = z.object({
  publicProjectId: z.string().trim().min(4),
  endpoint: z.string().url(),
  tags: z.array(z.string()).max(20).default([]),
  attributes: z.record(z.string(), z.string()).optional(),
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
    enforceRateLimit(`sdk-tags:${getClientIp(req)}`, { limit: 60, windowMs: 60_000 });
    const body = await req.json();
    const input = parseWithSchema(tagsSchema, body);
    const result = await updateSubscriberTags(input);

    if (result.immediateCount > 0) {
      after(async () => {
        try {
          await runWorkerBatch({ maxJobs: 5, batchSize: 50, lockOwner: "auto-tag" });
        } catch {
          // non-blocking
        }
      });
    }

    const res = apiSuccess(result, "Subscriber tags updated");
    Object.entries(corsHeaders).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (error) {
    const res = handleApiError(error);
    Object.entries(corsHeaders).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }
}
