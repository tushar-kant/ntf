import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema, safeUrlSchema } from "@/lib/validation";
import {
  createAutomationForProject,
  listAutomationsForProject,
} from "@/services/automation.service";
import { requireAuth } from "@/services/auth.service";

const createAutomationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  trigger: z.enum(["subscriber_joined", "tag_added", "custom_event"]),
  triggerTag: z.string().trim().max(40).optional(),
  eventName: z.string().trim().max(60).optional(),
  delayMinutes: z.number().int().min(0).max(43200).default(0),
  title: z.string().trim().min(1).max(100),
  body: z.string().trim().min(1).max(240),
  destinationUrl: safeUrlSchema,
  iconUrl: safeUrlSchema.optional().or(z.literal("")),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const automations = await listAutomationsForProject(user.userId, projectId);
    return apiSuccess({ automations }, "Automations retrieved");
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
    const input = parseWithSchema(createAutomationSchema, body);
    const automation = await createAutomationForProject(user.userId, projectId, {
      ...input,
      iconUrl: input.iconUrl || undefined,
    });
    return apiSuccess({ automation }, "Automation created", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
