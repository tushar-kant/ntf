import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { getOnboardingSummaryForUser } from "@/services/onboarding.service";

export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId") ?? undefined;
    const summary = await getOnboardingSummaryForUser(user.userId, projectId);
    return apiSuccess({ onboarding: summary }, "Onboarding status retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}
