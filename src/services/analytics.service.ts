import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { objectIdSchema } from "@/lib/validation";
import { CampaignModel } from "@/models/Campaign";
import { DeliveryModel } from "@/models/Delivery";
import { ProjectModel } from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";

export function calculateAcceptedCtrPercent(clicks: number, accepted: number): number {
  if (accepted <= 0 || clicks <= 0) return 0;
  return Number(((clicks / accepted) * 100).toFixed(2));
}

async function assertProjectOwned(userId: string, projectId: string) {
  const parsed = objectIdSchema.safeParse(projectId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  await connectToDatabase();
  const project = await ProjectModel.findOne({ _id: parsed.data, userId }).lean();
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  return project;
}

export async function listSubscribersForProject(
  userId: string,
  projectId: string,
  options?: { status?: string; limit?: number }
) {
  const project = await assertProjectOwned(userId, projectId);
  const query: Record<string, unknown> = {
    projectId: project._id,
    userId,
  };
  if (
    options?.status &&
    ["active", "expired", "unsubscribed"].includes(options.status)
  ) {
    query.status = options.status;
  }

  const limit = Math.min(options?.limit ?? 100, 200);
  const subs = await SubscriptionModel.find(query)
    .sort({ subscribedAt: -1 })
    .limit(limit)
    .lean();

  const counts = await SubscriptionModel.aggregate<{ _id: string; count: number }>([
    { $match: { projectId: project._id, userId: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const summary = { active: 0, expired: 0, unsubscribed: 0 };
  for (const row of counts) {
    if (row._id === "active" || row._id === "expired" || row._id === "unsubscribed") {
      summary[row._id] = row.count;
    }
  }

  return {
    summary,
    subscribers: subs.map((s) => ({
      id: s._id.toString(),
      status: s.status,
      origin: s.origin,
      browser: s.browser || "Unknown",
      subscribedAt: s.subscribedAt.toISOString(),
      lastSeenAt: s.lastSeenAt?.toISOString(),
      unsubscribedAt: s.unsubscribedAt?.toISOString(),
    })),
  };
}

export async function getProjectAnalytics(
  userId: string,
  projectId: string,
  days = 30
) {
  const project = await assertProjectOwned(userId, projectId);
  const windowDays = [7, 30, 90].includes(days) ? days : 30;
  const startDate = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
  const userObjId = new mongoose.Types.ObjectId(userId);

  const [subCounts, subGrowthRaw, campaignAgg, recentCampaigns] = await Promise.all([
    SubscriptionModel.aggregate<{ _id: string; count: number }>([
      { $match: { projectId: project._id, userId: userObjId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    SubscriptionModel.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          projectId: project._id,
          userId: userObjId,
          subscribedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$subscribedAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    CampaignModel.aggregate<{
      _id: null;
      campaignsCount: number;
      attempted: number;
      accepted: number;
      failed: number;
      expired: number;
      clicked: number;
    }>([
      {
        $match: {
          projectId: project._id,
          userId: userObjId,
          status: { $in: ["completed", "sending", "failed"] },
        },
      },
      {
        $group: {
          _id: null,
          campaignsCount: { $sum: 1 },
          attempted: { $sum: "$stats.attempted" },
          accepted: { $sum: "$stats.accepted" },
          failed: { $sum: "$stats.failed" },
          expired: { $sum: "$stats.expired" },
          clicked: { $sum: "$stats.clicked" },
        },
      },
    ]),
    CampaignModel.find({ projectId: project._id, userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const subscribers = { active: 0, expired: 0, unsubscribed: 0 };
  for (const row of subCounts) {
    if (row._id === "active" || row._id === "expired" || row._id === "unsubscribed") {
      subscribers[row._id] = row.count;
    }
  }

  const growthMap = new Map(subGrowthRaw.map((r) => [r._id, r.count]));
  const subscriberGrowth: Array<{ date: string; newSubscribers: number }> = [];
  for (let i = windowDays - 1; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    subscriberGrowth.push({
      date: key,
      newSubscribers: growthMap.get(key) ?? 0,
    });
  }

  const agg = campaignAgg[0] ?? {
    campaignsCount: 0,
    attempted: 0,
    accepted: 0,
    failed: 0,
    expired: 0,
    clicked: 0,
  };

  return {
    windowDays,
    subscribers,
    campaigns: {
      sentCount: agg.campaignsCount,
      attempted: agg.attempted,
      accepted: agg.accepted,
      failed: agg.failed,
      expired: agg.expired,
      clicked: agg.clicked,
      acceptedCtrPercent: calculateAcceptedCtrPercent(agg.clicked, agg.accepted),
    },
    subscriberGrowth,
    recentCampaigns: recentCampaigns.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      status: c.status,
      accepted: c.stats?.accepted ?? 0,
      failed: c.stats?.failed ?? 0,
      clicked: c.stats?.clicked ?? 0,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}

export async function listCampaignDeliveries(
  userId: string,
  projectId: string,
  campaignId: string
) {
  const project = await assertProjectOwned(userId, projectId);
  const parsedCampaignId = objectIdSchema.safeParse(campaignId);
  if (!parsedCampaignId.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  const deliveries = await DeliveryModel.find({
    projectId: project._id,
    userId,
    campaignId: parsedCampaignId.data,
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return deliveries.map((d) => ({
    id: d._id.toString(),
    status: d.status,
    providerStatusCode: d.providerStatusCode,
    errorCode: d.errorCode,
    attempts: d.attempts,
    attemptedAt: d.attemptedAt?.toISOString(),
    acceptedAt: d.acceptedAt?.toISOString(),
  }));
}
