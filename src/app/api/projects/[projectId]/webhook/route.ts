import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema, safeUrlSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import {
  getProjectWebhookConfig,
  sendTestWebhook,
  updateProjectWebhook,
} from "@/services/developer.service";

const updateWebhookSchema = z.object({
  url: safeUrlSchema.or(z.literal("")),
  enabled: z.boolean(),
  events: z.array(z.string()).max(10),
  rotateSecret: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const webhook = await getProjectWebhookConfig(user.userId, projectId);
    return apiSuccess({ webhook }, "Webhook configuration retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const body = await req.json();
    const input = parseWithSchema(updateWebhookSchema, body);
    const webhook = await updateProjectWebhook(user.userId, projectId, input);
    return apiSuccess({ webhook }, "Webhook configuration updated");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const result = await sendTestWebhook(user.userId, projectId);
    return apiSuccess({ result }, "Test webhook triggered");
  } catch (error) {
    return handleApiError(error);
  }
}
