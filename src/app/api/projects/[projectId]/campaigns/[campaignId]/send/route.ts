import { after } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { requireAuth } from "@/services/auth.service";
import { sendCampaignForProject } from "@/services/campaign.service";
import { runWorkerBatch } from "@/services/worker.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ projectId: string; campaignId: string }> }
) {
  try {
    const user = await requireAuth();
    enforceRateLimit(`campaign-send:${user.userId}`, {
      limit: 10,
      windowMs: 60_000,
    });
    const { projectId, campaignId } = await context.params;
    const campaign = await sendCampaignForProject(user.userId, projectId, campaignId);

    after(async () => {
      try {
        await runWorkerBatch({
          maxJobs: 5,
          batchSize: 50,
          lockOwner: `after-${campaign.id}`,
        });
      } catch (err) {
        console.error("[AFTER_WORKER_ERROR]", err instanceof Error ? err.message : "Unknown");
      }
    });

    return apiSuccess({ campaign }, "Campaign queued for delivery");
  } catch (error) {
    return handleApiError(error);
  }
}
