import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { getProjectAnalytics } from "@/services/analytics.service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const daysParam = Number(req.nextUrl.searchParams.get("days") || "30");
    const analytics = await getProjectAnalytics(user.userId, projectId, daysParam);
    return apiSuccess(analytics, "Analytics retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}
