import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { parseWithSchema } from "@/lib/validation";
import { requireAuth } from "@/services/auth.service";
import {
  deleteProjectForUser,
  getProjectForUser,
  updateProjectForUser,
} from "@/services/project.service";

const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  status: z.enum(["active", "paused"]).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const project = await getProjectForUser(user.userId, projectId);
    return apiSuccess({ project }, "Project retrieved");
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
    const input = parseWithSchema(updateProjectSchema, body);
    const project = await updateProjectForUser(user.userId, projectId, input);
    return apiSuccess({ project }, "Project updated");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    await deleteProjectForUser(user.userId, projectId);
    return apiSuccess({ deleted: true }, "Project deleted");
  } catch (error) {
    return handleApiError(error);
  }
}
