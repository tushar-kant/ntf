import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { objectIdSchema, parseWithSchema } from "@/lib/validation";
import { DEFAULT_OPT_IN_WIDGET, sanitizeHexColor } from "@/lib/widget-helpers";
import { ProjectModel } from "@/models/Project";
import { requireAuth } from "@/services/auth.service";

const widgetPatchSchema = z.object({
  enabled: z.boolean(),
  style: z.enum(["bell", "banner", "card"]),
  position: z.enum(["bottom-right", "bottom-left", "top"]),
  promptText: z.string().trim().min(2).max(120),
  buttonText: z.string().trim().min(2).max(40),
  accentColor: z.string().trim().max(20),
  delaySeconds: z.number().int().min(0).max(60),
  repromptHours: z
    .number()
    .int()
    .min(0)
    .max(720)
    .default(DEFAULT_OPT_IN_WIDGET.repromptHours),
});

async function assertOwnedProject(userId: string, projectId: string) {
  const parsed = objectIdSchema.safeParse(projectId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  await connectToDatabase();
  const project = await ProjectModel.findOne({ _id: parsed.data, userId });
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  return project;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const project = await assertOwnedProject(user.userId, projectId);
    const widget = {
      enabled: project.optInWidget?.enabled ?? DEFAULT_OPT_IN_WIDGET.enabled,
      style: project.optInWidget?.style ?? DEFAULT_OPT_IN_WIDGET.style,
      position: project.optInWidget?.position ?? DEFAULT_OPT_IN_WIDGET.position,
      promptText: project.optInWidget?.promptText ?? DEFAULT_OPT_IN_WIDGET.promptText,
      buttonText: project.optInWidget?.buttonText ?? DEFAULT_OPT_IN_WIDGET.buttonText,
      accentColor: project.optInWidget?.accentColor ?? DEFAULT_OPT_IN_WIDGET.accentColor,
      delaySeconds: project.optInWidget?.delaySeconds ?? DEFAULT_OPT_IN_WIDGET.delaySeconds,
      repromptHours: project.optInWidget?.repromptHours ?? DEFAULT_OPT_IN_WIDGET.repromptHours,
    };
    return apiSuccess({ widget }, "Widget configuration retrieved");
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
    const project = await assertOwnedProject(user.userId, projectId);
    const body = await req.json();
    const input = parseWithSchema(widgetPatchSchema, body);

    project.optInWidget = {
      enabled: input.enabled,
      style: input.style,
      position: input.position,
      promptText: input.promptText,
      buttonText: input.buttonText,
      accentColor: sanitizeHexColor(input.accentColor),
      delaySeconds: input.delaySeconds,
      repromptHours: input.repromptHours,
    };
    await project.save();

    return apiSuccess({ widget: project.optInWidget }, "Widget configuration saved");
  } catch (error) {
    return handleApiError(error);
  }
}
