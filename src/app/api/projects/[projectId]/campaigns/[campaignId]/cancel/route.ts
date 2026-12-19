import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { cancelCampaignForProject } from "@/services/campaign.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ projectId: string; campaignId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId, campaignId } = await context.params;
    const campaign = await cancelCampaignForProject(
      user.userId,
      projectId,
      campaignId
    );
    return apiSuccess({ campaign }, "Campaign cancelled");
  } catch (error) {
    return handleApiError(error);
  }
}
