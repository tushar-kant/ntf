import crypto from "node:crypto";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { DEFAULT_OPT_IN_WIDGET } from "@/lib/widget-helpers";
import { CampaignModel } from "@/models/Campaign";
import { ClickEventModel, type PushTrackingEventType } from "@/models/ClickEvent";
import { ProjectModel, type WidgetStyle } from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";
import {
  WidgetEventModel,
  type WidgetFunnelEventType,
} from "@/models/WidgetEvent";

export function hashEndpoint(endpoint: string): string {
  return crypto.createHash("sha256").update(endpoint).digest("hex");
}

export function detectBrowserName(userAgent?: string): string {
  if (!userAgent) return "Unknown";
  if (userAgent.includes("Edg/")) return "Edge";
  if (userAgent.includes("Firefox/")) return "Firefox";
  if (userAgent.includes("Chrome/") && !userAgent.includes("Edg/")) return "Chrome";
  if (userAgent.includes("Safari/") && !userAgent.includes("Chrome/")) return "Safari";
  return "Other";
}

/**
 * Validates an incoming request origin against a project's normalized domain.
 * Handles `www.` equivalence explicitly; does not silently trust arbitrary subdomains.
 */
export function isOriginAllowedForDomain(
  origin: string,
  projectDomain: string,
  allowLocalhost = process.env.NODE_ENV !== "production"
): boolean {
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const target = projectDomain.toLowerCase();

  if (allowLocalhost && target === "localhost") {
    return host === "localhost" || host === "127.0.0.1";
  }

  if (parsed.protocol !== "https:") {
    return false;
  }

  return host === target || host === `www.${target}` || `www.${host}` === target;
}

export async function getPublicSdkConfig(
  publicProjectId: string,
  requestOrigin?: string | null
) {
  await connectToDatabase();
  const project = await ProjectModel.findOne({
    publicProjectId,
    status: "active",
  }).lean();

  if (!project || !project.vapid?.publicKey) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Project configuration not found.", 404);
  }

  if (
    requestOrigin &&
    !isOriginAllowedForDomain(requestOrigin, project.domain)
  ) {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      "Origin is not authorized for this project.",
      403
    );
  }

  return {
    publicProjectId: project.publicProjectId,
    domain: project.domain,
    vapidPublicKey: project.vapid.publicKey,
    verified: project.verification.status === "verified",
    optInWidget: {
      enabled: project.optInWidget?.enabled ?? DEFAULT_OPT_IN_WIDGET.enabled,
      style: project.optInWidget?.style ?? DEFAULT_OPT_IN_WIDGET.style,
      position: project.optInWidget?.position ?? DEFAULT_OPT_IN_WIDGET.position,
      promptText: project.optInWidget?.promptText ?? DEFAULT_OPT_IN_WIDGET.promptText,
      buttonText: project.optInWidget?.buttonText ?? DEFAULT_OPT_IN_WIDGET.buttonText,
      accentColor: project.optInWidget?.accentColor ?? DEFAULT_OPT_IN_WIDGET.accentColor,
      delaySeconds: project.optInWidget?.delaySeconds ?? DEFAULT_OPT_IN_WIDGET.delaySeconds,
      repromptHours: project.optInWidget?.repromptHours ?? DEFAULT_OPT_IN_WIDGET.repromptHours,
    },
  };
}

export async function registerPushSubscription(input: {
  publicProjectId: string;
  origin: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
  timezone?: string;
}) {
  await connectToDatabase();

  const project = await ProjectModel.findOne({
    publicProjectId: input.publicProjectId,
    status: "active",
  }).lean();

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Project not found.", 404);
  }

  if (!isOriginAllowedForDomain(input.origin, project.domain)) {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      "Subscription origin does not match the project's domain.",
      403
    );
  }

  let endpointUrl: URL;
  try {
    endpointUrl = new URL(input.endpoint);
  } catch {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Invalid push endpoint.", 400);
  }

  if (endpointUrl.protocol !== "https:") {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "Push endpoint must use HTTPS.",
      400
    );
  }

  const endpointHash = hashEndpoint(input.endpoint);
  const now = new Date();
  const normalizedDeviceId = input.deviceId?.trim() || undefined;
  const normalizedIp = input.ipAddress?.trim().slice(0, 64) || undefined;

  const existingByEndpoint = await SubscriptionModel.findOne({
    projectId: project._id,
    endpointHash,
  }).lean();

  const existingByDevice =
    !existingByEndpoint && normalizedDeviceId
      ? await SubscriptionModel.findOne({
          projectId: project._id,
          deviceId: normalizedDeviceId,
          status: "active",
        }).lean()
      : null;

  const alreadySubscribed = Boolean(
    (existingByEndpoint && existingByEndpoint.status === "active") || existingByDevice
  );

  const filter = existingByDevice
    ? { _id: existingByDevice._id }
    : { projectId: project._id, endpointHash };

  await SubscriptionModel.findOneAndUpdate(
    filter,
    {
      $set: {
        userId: project.userId,
        projectId: project._id,
        endpoint: input.endpoint,
        endpointHash,
        keys: {
          p256dh: input.keys.p256dh,
          auth: input.keys.auth,
        },
        status: "active",
        origin: input.origin,
        ...(normalizedDeviceId ? { deviceId: normalizedDeviceId } : {}),
        ...(normalizedIp ? { lastActiveIp: normalizedIp } : {}),
        userAgent: input.userAgent?.slice(0, 300),
        browser: detectBrowserName(input.userAgent),
        ...(input.timezone ? { timezone: input.timezone } : {}),
        lastSeenAt: now,
      },
      $setOnInsert: {
        subscribedAt: now,
      },
      $unset: {
        unsubscribedAt: 1,
      },
    },
    { upsert: !existingByDevice, returnDocument: "after" }
  );

  return {
    subscribed: true,
    status: "active" as const,
    alreadySubscribed,
  };
}

export async function unsubscribePushSubscription(input: {
  publicProjectId: string;
  origin: string;
  endpoint: string;
}) {
  await connectToDatabase();

  const project = await ProjectModel.findOne({
    publicProjectId: input.publicProjectId,
  }).lean();

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Project not found.", 404);
  }

  if (!isOriginAllowedForDomain(input.origin, project.domain)) {
    throw new AppError(ErrorCodes.FORBIDDEN, "Origin not authorized.", 403);
  }

  const endpointHash = hashEndpoint(input.endpoint);

  await SubscriptionModel.updateOne(
    { projectId: project._id, endpointHash },
    {
      $set: {
        status: "unsubscribed",
        unsubscribedAt: new Date(),
      },
    }
  );

  return { unsubscribed: true };
}

export async function recordSdkClick(input: {
  publicProjectId: string;
  campaignId: string;
  endpoint?: string;
  eventType?: PushTrackingEventType;
  action?: string;
  ipAddress?: string;
}) {
  if (!mongoose.Types.ObjectId.isValid(input.campaignId)) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, "Invalid campaignId.", 400);
  }

  await connectToDatabase();
  const project = await ProjectModel.findOne({
    publicProjectId: input.publicProjectId,
  }).lean();

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Project not found.", 404);
  }

  const eventType: PushTrackingEventType = input.eventType ?? "click";
  const now = new Date();
  const normalizedIp = input.ipAddress?.trim().slice(0, 64) || undefined;

  let subscriptionId: mongoose.Types.ObjectId | undefined;
  if (input.endpoint) {
    const sub = await SubscriptionModel.findOne({
      projectId: project._id,
      endpointHash: hashEndpoint(input.endpoint),
    })
      .select("_id")
      .lean();
    subscriptionId = sub?._id;
    if (subscriptionId) {
      await SubscriptionModel.updateOne(
        { _id: subscriptionId },
        {
          $set: {
            lastSeenAt: now,
            ...(normalizedIp ? { lastActiveIp: normalizedIp } : {}),
          },
        }
      );
    }
  }

  await ClickEventModel.create({
    userId: project.userId,
    projectId: project._id,
    campaignId: new mongoose.Types.ObjectId(input.campaignId),
    subscriptionId,
    eventType,
    ...(eventType === "click" && input.action ? { action: input.action.slice(0, 64) } : {}),
    clickedAt: now,
  });

  const statField =
    eventType === "impression"
      ? "stats.shown"
      : eventType === "dismiss"
      ? "stats.dismissed"
      : "stats.clicked";

  await CampaignModel.updateOne(
    { _id: input.campaignId, projectId: project._id },
    { $inc: { [statField]: 1 } }
  );

  return { recorded: true, eventType };
}

export async function recordWidgetFunnelEvent(input: {
  publicProjectId: string;
  eventType: WidgetFunnelEventType;
  widgetStyle?: WidgetStyle;
  deviceId?: string;
}) {
  await connectToDatabase();
  const project = await ProjectModel.findOne({
    publicProjectId: input.publicProjectId,
    status: "active",
  })
    .select("_id userId")
    .lean();

  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Project not found.", 404);
  }

  await WidgetEventModel.create({
    userId: project.userId,
    projectId: project._id,
    eventType: input.eventType,
    widgetStyle: input.widgetStyle ?? "bell",
    deviceId: input.deviceId?.trim().slice(0, 128) || undefined,
    createdAt: new Date(),
  });

  return { recorded: true, eventType: input.eventType };
}
