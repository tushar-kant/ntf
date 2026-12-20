import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/services/auth.service";
import { listApiLogs } from "@/services/developer.service";

export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const logs = await listApiLogs(user.userId, {
      projectId: searchParams.get("projectId") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      endpoint: searchParams.get("endpoint") ?? undefined,
      source: searchParams.get("source") ?? undefined,
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
    });
    return apiSuccess({ logs }, "API logs retrieved");
  } catch (error) {
    return handleApiError(error);
  }
}
