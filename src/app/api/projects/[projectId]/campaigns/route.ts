import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema, safeUrlSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import {
  createCampaignForProject,
  listCampaignsForProject,
} from "@/services/campaign.service";

const createCampaignSchema = z.object({
  name: z.string().trim().min(2, "Campaign name must be at least 2 characters.").max(100),
  title: z.string().trim().min(1, "Notification title is required.").max(100),
  body: z.string().trim().min(1, "Message body is required.").max(240),
  destinationUrl: safeUrlSchema,
  iconUrl: safeUrlSchema.optional().or(z.literal("")),
  imageUrl: safeUrlSchema.optional().or(z.literal("")),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const campaigns = await listCampaignsForProject(user.userId, projectId);
    return apiSuccess({ campaigns }, "Campaigns retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const body = await req.json();
    const input = parseWithSchema(createCampaignSchema, body);
    const campaign = await createCampaignForProject(user.userId, projectId, {
      ...input,
      iconUrl: input.iconUrl || undefined,
      imageUrl: input.imageUrl || undefined,
    });
    return apiSuccess({ campaign }, "Campaign draft created", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
