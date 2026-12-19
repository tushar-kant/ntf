import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { listCampaignDeliveries } from "@/services/analytics.service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string; campaignId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId, campaignId } = await context.params;
    const deliveries = await listCampaignDeliveries(
      user.userId,
      projectId,
      campaignId
    );
    return apiSuccess({ deliveries }, "Deliveries retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}
