import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdmin } from "@/services/auth.service";
import { runWorkerBatch } from "@/services/worker.service";

export async function POST() {
  try {
    const admin = await requireAdmin();
    const result = await runWorkerBatch({
      maxJobs: 10,
      batchSize: 50,
      lockOwner: `admin-${admin.userId}`,
    });
    return apiSuccess(result, "Worker batch executed");
  } catch (error) {
    return handleApiError(error);
  }
}
