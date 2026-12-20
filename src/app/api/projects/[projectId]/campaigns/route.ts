import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema, safeUrlSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import {
  createCampaignForProject,
  listCampaignsForProject,
} from "@/services/campaign.service";

const actionButtonSchema = z.object({
  action: z.string().trim().min(1).max(32),
  title: z.string().trim().min(1).max(40),
  url: safeUrlSchema.optional().or(z.literal("")),
});

const audienceSchema = z.object({
  type: z.enum(["all", "browser", "recent", "tag"]).default("all"),
  browser: z.string().trim().max(40).optional(),
  recentDays: z.number().int().min(1).max(365).optional(),
  tag: z.string().trim().max(40).optional(),
});

const createCampaignSchema = z.object({
  name: z.string().trim().min(2, "Campaign name must be at least 2 characters.").max(100),
  title: z.string().trim().min(1, "Notification title is required.").max(100),
  body: z.string().trim().min(1, "Message body is required.").max(240),
  destinationUrl: safeUrlSchema,
  iconUrl: safeUrlSchema.optional().or(z.literal("")),
  imageUrl: safeUrlSchema.optional().or(z.literal("")),
  actions: z.array(actionButtonSchema).max(2).optional(),
  audience: audienceSchema.optional(),
  quietHours: z
    .object({
      enabled: z.boolean(),
      startHour: z.number().int().min(0).max(23),
      endHour: z.number().int().min(0).max(23),
    })
    .optional(),
  scheduledAt: z.string().datetime().optional().or(z.literal("")),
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
      actions: input.actions?.map((a) => ({
        action: a.action,
        title: a.title,
        url: a.url || undefined,
      })),
      scheduledAt: input.scheduledAt || undefined,
    });
    return apiSuccess({ campaign }, "Campaign draft created", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
