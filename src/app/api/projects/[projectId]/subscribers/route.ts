import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { listSubscribersForProject } from "@/services/analytics.service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const status = req.nextUrl.searchParams.get("status") || undefined;
    const result = await listSubscribersForProject(user.userId, projectId, {
      status,
      limit: 100,
    });
    return apiSuccess(result, "Subscribers retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}
