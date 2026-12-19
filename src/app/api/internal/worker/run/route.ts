import crypto from "node:crypto";
import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getServerEnv } from "@/lib/env";
import { ErrorCodes } from "@/lib/errors";
import { runWorkerBatch } from "@/services/worker.service";

function isValidBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const token = authHeader.slice(7).trim();
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expectedSecret, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  try {
    const { WORKER_SECRET } = getServerEnv();
    if (!WORKER_SECRET) {
      return apiError(
        ErrorCodes.INTERNAL_ERROR,
        "Worker secret is not configured.",
        503
      );
    }

    if (!isValidBearerSecret(req.headers.get("authorization"), WORKER_SECRET)) {
      return apiError(ErrorCodes.UNAUTHORIZED, "Invalid worker authorization.", 401);
    }

    const result = await runWorkerBatch({
      maxJobs: 5,
      batchSize: 50,
    });

    return apiSuccess(result, "Worker batch completed");
  } catch (error) {
    return handleApiError(error);
  }
}
