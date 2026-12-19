import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { getProjectSetupConfig } from "@/services/project.service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const config = await getProjectSetupConfig(user.userId, projectId);
    return apiSuccess(config, "Project setup configuration retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}
