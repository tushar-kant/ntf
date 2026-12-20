import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import {
  deleteAutomationForProject,
  updateAutomationStatus,
} from "@/services/automation.service";
import { requireAuth } from "@/services/auth.service";

const patchSchema = z.object({
  status: z.enum(["active", "paused"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ projectId: string; automationId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId, automationId } = await context.params;
    const body = await req.json();
    const { status } = parseWithSchema(patchSchema, body);
    const automation = await updateAutomationStatus(
      user.userId,
      projectId,
      automationId,
      status
    );
    return apiSuccess({ automation }, "Automation updated");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ projectId: string; automationId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId, automationId } = await context.params;
    await deleteAutomationForProject(user.userId, projectId, automationId);
    return apiSuccess({ deleted: true }, "Automation deleted");
  } catch (error) {
    return handleApiError(error);
  }
}
