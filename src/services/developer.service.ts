import crypto from "node:crypto";
import mongoose from "mongoose";
import { generateVAPIDKeys } from "web-push";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { objectIdSchema } from "@/lib/validation";
import { ApiLogModel, type ApiLogSource } from "@/models/ApiLog";
import { ProjectModel } from "@/models/Project";

export function signWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

export const WEBHOOK_EVENTS = [
  "subscription.created",
  "subscription.unsubscribed",
  "campaign.completed",
  "campaign.failed",
] as const;

export async function recordApiLog(input: {
  userId: string;
  projectId?: string;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs?: number;
  source?: ApiLogSource;
  errorCode?: string;
  detail?: string;
}): Promise<void> {
  try {
    await connectToDatabase();
    await ApiLogModel.create({
      userId: input.userId,
      projectId: input.projectId || undefined,
      method: input.method.toUpperCase(),
      endpoint: input.endpoint,
      statusCode: input.statusCode,
      durationMs: input.durationMs ?? 0,
      source: input.source ?? "api",
      errorCode: input.errorCode,
      detail: input.detail?.slice(0, 400),
    });
  } catch {
    // Never fail primary request flow due to audit logging
  }
}

export async function listApiLogs(
  userId: string,
  filters: {
    projectId?: string;
    status?: string;
    endpoint?: string;
    source?: string;
    from?: string;
    to?: string;
    limit?: number;
  }
) {
  await connectToDatabase();
  const query: Record<string, unknown> = {
    userId: new mongoose.Types.ObjectId(userId),
  };

  if (filters.projectId && objectIdSchema.safeParse(filters.projectId).success) {
    query.projectId = new mongoose.Types.ObjectId(filters.projectId);
  }
  if (filters.source && ["sdk", "api", "webhook", "diagnostic"].includes(filters.source)) {
    query.source = filters.source;
  }
  if (filters.endpoint?.trim()) {
    const escaped = filters.endpoint.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.endpoint = new RegExp(escaped, "i");
  }
  if (filters.status) {
    if (filters.status === "2xx") query.statusCode = { $gte: 200, $lt: 300 };
    else if (filters.status === "4xx") query.statusCode = { $gte: 400, $lt: 500 };
    else if (filters.status === "5xx") query.statusCode = { $gte: 500 };
    else if (/^\d{3}$/.test(filters.status)) query.statusCode = Number(filters.status);
  }
  if (filters.from || filters.to) {
    const dateRange: Record<string, Date> = {};
    if (filters.from && !Number.isNaN(Date.parse(filters.from))) {
      dateRange.$gte = new Date(filters.from);
    }
    if (filters.to && !Number.isNaN(Date.parse(filters.to))) {
      dateRange.$lte = new Date(filters.to);
    }
    if (Object.keys(dateRange).length > 0) {
      query.createdAt = dateRange;
    }
  }

  const limit = Math.min(filters.limit ?? 50, 100);
  const logs = await ApiLogModel.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return logs.map((l) => ({
    id: l._id.toString(),
    projectId: l.projectId?.toString(),
    method: l.method,
    endpoint: l.endpoint,
    statusCode: l.statusCode,
    durationMs: l.durationMs,
    source: l.source,
    errorCode: l.errorCode,
    detail: l.detail,
    createdAt: l.createdAt.toISOString(),
  }));
}

export async function createSandboxProject(userId: string) {
  await connectToDatabase();
  const existingSandbox = await ProjectModel.findOne({ userId, isSandbox: true });
  if (existingSandbox) {
    return {
      id: existingSandbox._id.toString(),
      name: existingSandbox.name,
      domain: existingSandbox.domain,
      publicProjectId: existingSandbox.publicProjectId,
      isSandbox: true,
      verificationStatus: existingSandbox.verification.status,
      vapidPublicKey: existingSandbox.vapid?.publicKey,
    };
  }

  const vapid = generateVAPIDKeys();
  const publicProjectId = `nb_sbx_${crypto.randomBytes(6).toString("hex")}`;
  const rawSecret = `nbsk_${crypto.randomBytes(24).toString("hex")}`;
  const secretKeyHash = crypto.createHash("sha256").update(rawSecret).digest("hex");

  const project = await ProjectModel.create({
    userId,
    name: "Sandbox Test App",
    domain: "localhost:3000",
    publicProjectId,
    secretKeyHash,
    isSandbox: true,
    verification: {
      status: "verified",
      method: "file",
      verifiedAt: new Date(),
    },
    vapid: {
      publicKey: vapid.publicKey,
      encryptedPrivateKey: encryptSecret(vapid.privateKey),
    },
    status: "active",
  });

  return {
    id: project._id.toString(),
    name: project.name,
    domain: project.domain,
    publicProjectId: project.publicProjectId,
    isSandbox: true,
    verificationStatus: project.verification.status,
    vapidPublicKey: project.vapid?.publicKey,
  };
}

export async function getProjectWebhookConfig(userId: string, projectId: string) {
  const parsed = objectIdSchema.safeParse(projectId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  await connectToDatabase();
  const project = await ProjectModel.findOne({ _id: parsed.data, userId }).select(
    "+webhook.encryptedSecret"
  );
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  return {
    url: project.webhook?.url || "",
    enabled: Boolean(project.webhook?.enabled),
    events: project.webhook?.events ?? ["subscription.created", "campaign.completed"],
    hasSecret: Boolean(project.webhook?.encryptedSecret),
  };
}

export async function updateProjectWebhook(
  userId: string,
  projectId: string,
  input: {
    url: string;
    enabled: boolean;
    events: string[];
    rotateSecret?: boolean;
  }
) {
  const parsed = objectIdSchema.safeParse(projectId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  await connectToDatabase();
  const project = await ProjectModel.findOne({ _id: parsed.data, userId }).select(
    "+webhook.encryptedSecret"
  );
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }

  let secretOnce: string | undefined;
  let encryptedSecret = project.webhook?.encryptedSecret;
  if (!encryptedSecret || input.rotateSecret) {
    secretOnce = `whsec_${crypto.randomBytes(20).toString("hex")}`;
    encryptedSecret = encryptSecret(secretOnce);
  }

  project.webhook = {
    url: input.url.trim(),
    enabled: input.enabled,
    events: input.events.filter((e) =>
      (WEBHOOK_EVENTS as readonly string[]).includes(e)
    ),
    encryptedSecret,
  };
  await project.save();

  return {
    url: project.webhook.url || "",
    enabled: project.webhook.enabled,
    events: project.webhook.events,
    secretOnce,
  };
}

export async function dispatchProjectWebhook(
  projectId: string,
  event: (typeof WEBHOOK_EVENTS)[number],
  data: Record<string, unknown>
): Promise<{ delivered: boolean; statusCode: number }> {
  try {
    await connectToDatabase();
    const project = await ProjectModel.findById(projectId).select(
      "+webhook.encryptedSecret"
    );
    if (
      !project ||
      !project.webhook?.enabled ||
      !project.webhook.url ||
      !project.webhook.events.includes(event)
    ) {
      return { delivered: false, statusCode: 0 };
    }

    const body = JSON.stringify({
      id: `evt_${crypto.randomBytes(8).toString("hex")}`,
      event,
      projectId: project.publicProjectId,
      createdAt: new Date().toISOString(),
      data,
    });

    const secret = project.webhook.encryptedSecret
      ? decryptSecret(project.webhook.encryptedSecret)
      : "";
    const signature = secret ? signWebhookPayload(body, secret) : "";

    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    let statusCode = 0;

    try {
      const res = await fetch(project.webhook.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-NotifyBuff-Event": event,
          ...(signature ? { "X-NotifyBuff-Signature": signature } : {}),
        },
        body,
        signal: controller.signal,
      });
      statusCode = res.status;
    } catch {
      statusCode = 502;
    } finally {
      clearTimeout(timer);
    }

    await recordApiLog({
      userId: project.userId.toString(),
      projectId: project._id.toString(),
      method: "POST",
      endpoint: project.webhook.url,
      statusCode,
      durationMs: Date.now() - started,
      source: "webhook",
      detail: `Event: ${event}`,
    });

    return { delivered: statusCode >= 200 && statusCode < 300, statusCode };
  } catch {
    return { delivered: false, statusCode: 0 };
  }
}

export async function sendTestWebhook(userId: string, projectId: string) {
  const parsed = objectIdSchema.safeParse(projectId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  await connectToDatabase();
  const project = await ProjectModel.findOne({ _id: parsed.data, userId }).select(
    "+webhook.encryptedSecret"
  );
  if (!project || !project.webhook?.url) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "Save a webhook URL before sending a test event.",
      400
    );
  }

  const body = JSON.stringify({
    id: `evt_test_${crypto.randomBytes(6).toString("hex")}`,
    event: "subscription.created",
    projectId: project.publicProjectId,
    createdAt: new Date().toISOString(),
    data: { test: true, message: "NotifyBuff test webhook delivery" },
  });

  const secret = project.webhook.encryptedSecret
    ? decryptSecret(project.webhook.encryptedSecret)
    : "";
  const signature = secret ? signWebhookPayload(body, secret) : "";

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  let statusCode = 0;

  try {
    const res = await fetch(project.webhook.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-NotifyBuff-Event": "subscription.created",
        ...(signature ? { "X-NotifyBuff-Signature": signature } : {}),
      },
      body,
      signal: controller.signal,
    });
    statusCode = res.status;
  } catch {
    statusCode = 502;
  } finally {
    clearTimeout(timer);
  }

  await recordApiLog({
    userId,
    projectId: project._id.toString(),
    method: "POST",
    endpoint: project.webhook.url,
    statusCode,
    durationMs: Date.now() - started,
    source: "webhook",
    detail: "Test webhook delivery",
  });

  return {
    delivered: statusCode >= 200 && statusCode < 300,
    statusCode,
  };
}

export async function recordSdkDiagnostic(input: {
  publicProjectId: string;
  errorCode: string;
  detail: string;
}) {
  await connectToDatabase();
  const project = await ProjectModel.findOne({
    publicProjectId: input.publicProjectId,
  }).lean();
  if (!project) {
    return { recorded: false };
  }

  await recordApiLog({
    userId: project.userId.toString(),
    projectId: project._id.toString(),
    method: "POST",
    endpoint: "/api/sdk/diagnostics",
    statusCode: 200,
    source: "diagnostic",
    errorCode: input.errorCode.slice(0, 60),
    detail: input.detail.slice(0, 400),
  });

  return { recorded: true };
}
