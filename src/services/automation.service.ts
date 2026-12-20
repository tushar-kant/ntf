import crypto from "node:crypto";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { isValidDestinationUrl, objectIdSchema } from "@/lib/validation";
import {
  AutomationModel,
  type AutomationStatus,
  type AutomationTrigger,
  type IAutomation,
} from "@/models/Automation";
import { JobModel } from "@/models/Job";
import { ProjectModel } from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";

export function normalizeTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  const clean = new Set<string>();
  for (const t of tags) {
    if (typeof t !== "string") continue;
    const normalized = t.trim().toLowerCase().slice(0, 40);
    if (normalized) clean.add(normalized);
    if (clean.size >= 20) break;
  }
  return Array.from(clean);
}

export interface AutomationDto {
  id: string;
  projectId: string;
  name: string;
  trigger: AutomationTrigger;
  triggerTag?: string;
  eventName?: string;
  delayMinutes: number;
  title: string;
  body: string;
  destinationUrl: string;
  iconUrl?: string;
  status: AutomationStatus;
  stats: {
    triggered: number;
    accepted: number;
    failed: number;
    creditsCharged: number;
  };
  createdAt: string;
}

function toAutomationDto(a: IAutomation): AutomationDto {
  return {
    id: a._id.toString(),
    projectId: a.projectId.toString(),
    name: a.name,
    trigger: a.trigger,
    triggerTag: a.triggerTag,
    eventName: a.eventName,
    delayMinutes: a.delayMinutes,
    title: a.title,
    body: a.body,
    destinationUrl: a.destinationUrl,
    iconUrl: a.iconUrl,
    status: a.status,
    stats: {
      triggered: a.stats?.triggered ?? 0,
      accepted: a.stats?.accepted ?? 0,
      failed: a.stats?.failed ?? 0,
      creditsCharged: a.stats?.creditsCharged ?? 0,
    },
    createdAt: a.createdAt.toISOString(),
  };
}

async function assertProjectOwned(userId: string, projectId: string) {
  const parsed = objectIdSchema.safeParse(projectId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  await connectToDatabase();
  const project = await ProjectModel.findOne({ _id: parsed.data, userId });
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  return project;
}

export async function listAutomationsForProject(
  userId: string,
  projectId: string
): Promise<AutomationDto[]> {
  const project = await assertProjectOwned(userId, projectId);
  const automations = await AutomationModel.find({
    projectId: project._id,
    userId,
  })
    .sort({ createdAt: -1 })
    .limit(50);
  return automations.map(toAutomationDto);
}

export async function createAutomationForProject(
  userId: string,
  projectId: string,
  input: {
    name: string;
    trigger: AutomationTrigger;
    triggerTag?: string;
    eventName?: string;
    delayMinutes?: number;
    title: string;
    body: string;
    destinationUrl: string;
    iconUrl?: string;
  }
): Promise<AutomationDto> {
  const project = await assertProjectOwned(userId, projectId);
  const allowLocalhost = process.env.NODE_ENV !== "production";
  if (!isValidDestinationUrl(input.destinationUrl, { allowLocalhost })) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "Destination URL must use HTTPS (localhost HTTP allowed in dev).",
      400
    );
  }

  const automation = await AutomationModel.create({
    userId,
    projectId: project._id,
    name: input.name.trim(),
    trigger: input.trigger,
    triggerTag:
      input.trigger === "tag_added" ? input.triggerTag?.trim().toLowerCase() : undefined,
    eventName:
      input.trigger === "custom_event" ? input.eventName?.trim().toLowerCase() : undefined,
    delayMinutes: Math.max(0, Math.min(input.delayMinutes ?? 0, 43200)),
    title: input.title.trim(),
    body: input.body.trim(),
    destinationUrl: input.destinationUrl.trim(),
    iconUrl: input.iconUrl?.trim() || undefined,
    status: "active",
  });

  return toAutomationDto(automation);
}

export async function updateAutomationStatus(
  userId: string,
  projectId: string,
  automationId: string,
  status: AutomationStatus
): Promise<AutomationDto> {
  const project = await assertProjectOwned(userId, projectId);
  const parsed = objectIdSchema.safeParse(automationId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Automation not found.", 404);
  }

  const automation = await AutomationModel.findOneAndUpdate(
    { _id: parsed.data, projectId: project._id, userId },
    { $set: { status } },
    { returnDocument: "after" }
  );
  if (!automation) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Automation not found.", 404);
  }
  return toAutomationDto(automation);
}

export async function deleteAutomationForProject(
  userId: string,
  projectId: string,
  automationId: string
): Promise<void> {
  const project = await assertProjectOwned(userId, projectId);
  const parsed = objectIdSchema.safeParse(automationId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Automation not found.", 404);
  }
  await AutomationModel.deleteOne({
    _id: parsed.data,
    projectId: project._id,
    userId,
  });
}

export async function enqueueMatchingAutomations(input: {
  projectId: string;
  userId: string;
  subscriptionId: string;
  trigger: AutomationTrigger;
  tags?: string[];
  eventName?: string;
}): Promise<{ queuedCount: number; immediateCount: number }> {
  await connectToDatabase();
  const query: Record<string, unknown> = {
    projectId: input.projectId,
    userId: input.userId,
    trigger: input.trigger,
    status: "active",
  };

  if (input.trigger === "tag_added" && input.tags && input.tags.length > 0) {
    query.triggerTag = { $in: input.tags };
  } else if (input.trigger === "custom_event" && input.eventName) {
    query.eventName = input.eventName.trim().toLowerCase();
  }

  const automations = await AutomationModel.find(query).lean();
  let queuedCount = 0;
  let immediateCount = 0;

  for (const auto of automations) {
    const runAt = new Date(Date.now() + (auto.delayMinutes ?? 0) * 60_000);
    const idempotencyKey = `auto:${auto._id.toString()}:${input.subscriptionId}:${
      auto.trigger === "custom_event" ? Date.now() : auto.trigger
    }`;

    const res = await JobModel.updateOne(
      { idempotencyKey },
      {
        $setOnInsert: {
          type: "send_automation",
          userId: auto.userId,
          projectId: auto.projectId,
          automationId: auto._id,
          subscriptionId: input.subscriptionId,
          status: "pending",
          runAt,
          attempts: 0,
          maxAttempts: 3,
          idempotencyKey,
        },
      },
      { upsert: true }
    );

    if ((res.upsertedCount ?? 0) > 0) {
      queuedCount += 1;
      if ((auto.delayMinutes ?? 0) === 0) {
        immediateCount += 1;
      }
      await AutomationModel.updateOne(
        { _id: auto._id },
        { $inc: { "stats.triggered": 1 } }
      );
    }
  }

  return { queuedCount, immediateCount };
}

export async function updateSubscriberTags(input: {
  publicProjectId: string;
  endpoint: string;
  tags: string[];
  attributes?: Record<string, string>;
}) {
  await connectToDatabase();
  const project = await ProjectModel.findOne({
    publicProjectId: input.publicProjectId,
    status: "active",
  }).lean();
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Project not found.", 404);
  }

  const endpointHash = crypto
    .createHash("sha256")
    .update(input.endpoint)
    .digest("hex");
  const cleanTags = normalizeTags(input.tags);

  const updateOps: Record<string, unknown> = {};
  if (cleanTags.length > 0) {
    updateOps.$addToSet = { tags: { $each: cleanTags } };
  }
  if (input.attributes && Object.keys(input.attributes).length > 0) {
    const attrSets: Record<string, string> = {};
    for (const [k, v] of Object.entries(input.attributes).slice(0, 10)) {
      if (typeof k === "string" && typeof v === "string") {
        attrSets[`attributes.${k.trim().slice(0, 40)}`] = v.trim().slice(0, 120);
      }
    }
    if (Object.keys(attrSets).length > 0) {
      updateOps.$set = attrSets;
    }
  }

  const sub = await SubscriptionModel.findOneAndUpdate(
    { projectId: project._id, endpointHash, status: "active" },
    updateOps,
    { returnDocument: "after" }
  );

  if (!sub) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Active subscription not found.", 404);
  }

  const autoRes =
    cleanTags.length > 0
      ? await enqueueMatchingAutomations({
          projectId: project._id.toString(),
          userId: project.userId.toString(),
          subscriptionId: sub._id.toString(),
          trigger: "tag_added",
          tags: cleanTags,
        })
      : { queuedCount: 0, immediateCount: 0 };

  return {
    tags: sub.tags,
    automationsQueued: autoRes.queuedCount,
    immediateCount: autoRes.immediateCount,
  };
}

export async function triggerCustomEventForSubscriber(input: {
  publicProjectId: string;
  endpoint: string;
  eventName: string;
}) {
  await connectToDatabase();
  const project = await ProjectModel.findOne({
    publicProjectId: input.publicProjectId,
    status: "active",
  }).lean();
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Project not found.", 404);
  }

  const endpointHash = crypto
    .createHash("sha256")
    .update(input.endpoint)
    .digest("hex");

  const sub = await SubscriptionModel.findOne({
    projectId: project._id,
    endpointHash,
    status: "active",
  }).lean();
  if (!sub) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Active subscription not found.", 404);
  }

  return enqueueMatchingAutomations({
    projectId: project._id.toString(),
    userId: project.userId.toString(),
    subscriptionId: sub._id.toString(),
    trigger: "custom_event",
    eventName: input.eventName,
  });
}
