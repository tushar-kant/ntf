import { requireAuth } from "@/services/auth.service";
import { getCampaignForProject } from "@/services/campaign.service";

export async function GET(
  req: Request,
  context: { params: Promise<{ projectId: string; campaignId: string }> }
) {
  const user = await requireAuth();
  const { projectId, campaignId } = await context.params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const startedAt = Date.now();
      const maxDurationMs = 60_000;

      while (!req.signal.aborted && Date.now() - startedAt < maxDurationMs) {
        try {
          const campaign = await getCampaignForProject(
            user.userId,
            projectId,
            campaignId
          );
          const payload = JSON.stringify({
            status: campaign.status,
            stats: campaign.stats,
            creditsCharged: campaign.creditsCharged,
            completedAt: campaign.completedAt,
          });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));

          if (
            campaign.status === "completed" ||
            campaign.status === "failed" ||
            campaign.status === "cancelled"
          ) {
            break;
          }
        } catch {
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
