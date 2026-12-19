import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema, safeUrlSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import {
  getCampaignForProject,
  updateCampaignForProject,
} from "@/services/campaign.service";

const updateCampaignSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  title: z.string().trim().min(1).max(100).optional(),
  body: z.string().trim().min(1).max(240).optional(),
  destinationUrl: safeUrlSchema.optional(),
  iconUrl: safeUrlSchema.optional().or(z.literal("")),
  imageUrl: safeUrlSchema.optional().or(z.literal("")),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string; campaignId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId, campaignId } = await context.params;
    const campaign = await getCampaignForProject(user.userId, projectId, campaignId);
    return apiSuccess({ campaign }, "Campaign retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ projectId: string; campaignId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId, campaignId } = await context.params;
    const body = await req.json();
    const input = parseWithSchema(updateCampaignSchema, body);
    const campaign = await updateCampaignForProject(
      user.userId,
      projectId,
      campaignId,
      input
    );
    return apiSuccess({ campaign }, "Campaign updated");
  } catch (error) {
    return handleApiError(error);
  }
}
