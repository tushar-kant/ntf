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

async function handleWorkerTrigger(req: Request) {
  try {
    const { WORKER_SECRET } = getServerEnv();
    const cronSecret = process.env.CRON_SECRET || undefined;
    const validSecrets = [WORKER_SECRET, cronSecret].filter(
      (value): value is string => Boolean(value)
    );

    if (validSecrets.length === 0) {
      return apiError(
        ErrorCodes.INTERNAL_ERROR,
        "Worker secret is not configured.",
        503
      );
    }

    const authHeader = req.headers.get("authorization");
    const isAuthorized = validSecrets.some((secret) =>
      isValidBearerSecret(authHeader, secret)
    );

    if (!isAuthorized) {
      return apiError(ErrorCodes.UNAUTHORIZED, "Invalid worker authorization.", 401);
    }

    const result = await runWorkerBatch({
      maxJobs: 10,
      batchSize: 50,
    });

    return apiSuccess(result, "Worker batch completed");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(req: Request) {
  return handleWorkerTrigger(req);
}

export async function POST(req: Request) {
  return handleWorkerTrigger(req);
}
