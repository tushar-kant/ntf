import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { createSandboxProject } from "@/services/developer.service";

export async function POST() {
  try {
    const user = await requireAuth();
    const project = await createSandboxProject(user.userId);
    return apiSuccess({ project }, "Sandbox project ready", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
