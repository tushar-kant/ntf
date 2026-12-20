import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { duplicateCampaignForProject } from "@/services/campaign.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ projectId: string; campaignId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId, campaignId } = await context.params;
    const campaign = await duplicateCampaignForProject(
      user.userId,
      projectId,
      campaignId
    );
    return apiSuccess({ campaign }, "Campaign duplicated as draft", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
