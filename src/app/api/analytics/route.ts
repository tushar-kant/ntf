import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { getScopedAnalytics } from "@/services/analytics.service";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
    const campaignId = req.nextUrl.searchParams.get("campaignId") || undefined;
    const daysParam = Number(req.nextUrl.searchParams.get("days") || "30");

    const analytics = await getScopedAnalytics(user.userId, {
      projectId,
      campaignId,
      days: daysParam,
    });
    return apiSuccess(analytics, "Scoped analytics retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}
