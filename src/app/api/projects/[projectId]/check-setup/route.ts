import { apiSuccess, handleApiError } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { requireAuth } from "@/services/auth.service";
import { runAutomaticSetupCheck } from "@/services/onboarding.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    enforceRateLimit(`setup-check:${user.userId}`, {
      limit: 15,
      windowMs: 60_000,
    });
    const { projectId } = await context.params;
    const diagnostics = await runAutomaticSetupCheck(user.userId, projectId);
    return apiSuccess({ diagnostics }, "Setup diagnostics completed");
  } catch (error) {
    return handleApiError(error);
  }
}
