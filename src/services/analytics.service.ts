import mongoose from "mongoose";
import {
  computeCreditForecast,
  detectDeviceType,
  explainDeliveryFailure,
  generateRecommendations,
  type ActionRecommendation,
  type CreditForecast,
  type FailureExplanation,
} from "@/lib/analytics-helpers";
import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { objectIdSchema } from "@/lib/validation";
import { CampaignModel } from "@/models/Campaign";
import { ClickEventModel } from "@/models/ClickEvent";
import { DeliveryModel } from "@/models/Delivery";
import { ProjectModel } from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";
import { WidgetEventModel } from "@/models/WidgetEvent";
import { getWalletSummary } from "@/services/wallet.service";

export interface OptInFunnelStats {
  impressions: number;
  accepted: number;
  rejected: number;
  dismissed: number;
  acceptRatePercent: number;
}

function buildOptInFunnel(
  rows: Array<{ _id: string; count: number }>
): OptInFunnelStats {
  let impressions = 0;
  let accepted = 0;
  let rejected = 0;
  let dismissed = 0;
  for (const row of rows) {
    if (row._id === "impression") impressions = row.count;
    else if (row._id === "accepted") accepted = row.count;
    else if (row._id === "rejected") rejected = row.count;
    else if (row._id === "dismissed") dismissed = row.count;
  }
  const acceptRatePercent =
    impressions > 0 ? Number(((accepted / impressions) * 100).toFixed(1)) : 0;
  return { impressions, accepted, rejected, dismissed, acceptRatePercent };
}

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
      timezone: s.timezone,
      lastActiveIp: s.lastActiveIp,
      tags: s.tags ?? [],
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

  const [subCounts, subGrowthRaw, campaignAgg, recentCampaigns, widgetFunnelRaw] =
    await Promise.all([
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
      shown: number;
      clicked: number;
      dismissed: number;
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
          shown: { $sum: "$stats.shown" },
          clicked: { $sum: "$stats.clicked" },
          dismissed: { $sum: "$stats.dismissed" },
        },
      },
    ]),
    CampaignModel.find({ projectId: project._id, userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    WidgetEventModel.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          projectId: project._id,
          userId: userObjId,
          createdAt: { $gte: startDate },
        },
      },
      { $group: { _id: "$eventType", count: { $sum: 1 } } },
    ]),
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
    shown: 0,
    clicked: 0,
    dismissed: 0,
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
      shown: agg.shown,
      clicked: agg.clicked,
      dismissed: agg.dismissed,
      acceptedCtrPercent: calculateAcceptedCtrPercent(agg.clicked, agg.accepted),
    },
    optInFunnel: buildOptInFunnel(widgetFunnelRaw),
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

export interface DashboardInsights {
  kpis: {
    activeSubscribers: number;
    newSubscribers30d: number;
    subscriberGrowthPercent: number;
    acceptedLast30d: number;
    clicksLast30d: number;
    ctrPercentLast30d: number;
    totalCredits: number;
    freeCredits: number;
    paidCredits: number;
  };
  performanceTrend: Array<{
    date: string;
    label: string;
    accepted: number;
    clicked: number;
  }>;
  recommendations: ActionRecommendation[];
  creditForecast: CreditForecast;
  topCampaigns: Array<{
    id: string;
    projectId: string;
    name: string;
    status: string;
    totalTargeted: number;
    accepted: number;
    clicked: number;
    failed: number;
    expired: number;
    ctrPercent: number;
    reachPercent: number;
  }>;
  growthSources: Array<{
    origin: string;
    count: number;
    sharePercent: number;
  }>;
  browserBreakdown: Array<{
    name: string;
    count: number;
    sharePercent: number;
  }>;
  deviceBreakdown: Array<{
    name: string;
    count: number;
    sharePercent: number;
  }>;
  failureExplanations: Array<
    FailureExplanation & {
      count: number;
    }
  >;
}

export async function getDashboardInsights(
  userId: string
): Promise<DashboardInsights> {
  await connectToDatabase();
  const userObjId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);

  const [
    wallet,
    projects,
    activeSubscribers,
    newSubscribers30d,
    campaign30dAgg,
    allSentCampaigns,
    activeSubsDocs,
    originAgg,
    failureAgg,
    acceptedTrendRaw,
    clickTrendRaw,
  ] = await Promise.all([
    getWalletSummary(userId),
    ProjectModel.find({ userId: userObjId }).sort({ createdAt: -1 }).lean(),
    SubscriptionModel.countDocuments({ userId: userObjId, status: "active" }),
    SubscriptionModel.countDocuments({
      userId: userObjId,
      status: "active",
      subscribedAt: { $gte: thirtyDaysAgo },
    }),
    CampaignModel.aggregate<{
      _id: null;
      accepted: number;
      clicked: number;
      creditsCharged: number;
    }>([
      {
        $match: {
          userId: userObjId,
          status: { $in: ["completed", "sending", "failed"] },
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: null,
          accepted: { $sum: "$stats.accepted" },
          clicked: { $sum: "$stats.clicked" },
          creditsCharged: { $sum: "$creditsCharged" },
        },
      },
    ]),
    CampaignModel.find({
      userId: userObjId,
      status: { $in: ["completed", "sending", "failed"] },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    SubscriptionModel.find({ userId: userObjId, status: "active" })
      .select("browser userAgent")
      .limit(2000)
      .lean(),
    SubscriptionModel.aggregate<{ _id: string; count: number }>([
      { $match: { userId: userObjId, status: "active" } },
      { $group: { _id: "$origin", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    DeliveryModel.aggregate<{ _id: string | null; count: number }>([
      {
        $match: {
          userId: userObjId,
          status: { $in: ["failed", "expired"] },
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      { $group: { _id: "$errorCode", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    DeliveryModel.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          userId: userObjId,
          status: "accepted",
          acceptedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$acceptedAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    ClickEventModel.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          userId: userObjId,
          eventType: { $nin: ["impression", "dismiss"] },
          clickedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const priorSubs = Math.max(0, activeSubscribers - newSubscribers30d);
  const subscriberGrowthPercent =
    priorSubs > 0
      ? Number(((newSubscribers30d / priorSubs) * 100).toFixed(1))
      : newSubscribers30d > 0
        ? 100
        : 0;

  const acceptedLast30d = campaign30dAgg[0]?.accepted ?? 0;
  const clicksLast30d = campaign30dAgg[0]?.clicked ?? 0;
  const creditsUsedLast30Days = campaign30dAgg[0]?.creditsCharged ?? 0;
  const ctrPercentLast30d = calculateAcceptedCtrPercent(
    clicksLast30d,
    acceptedLast30d
  );

  // Build 7-day trend
  const acceptedMap = new Map(acceptedTrendRaw.map((r) => [r._id, r.count]));
  const clickMap = new Map(clickTrendRaw.map((r) => [r._id, r.count]));
  const performanceTrend: DashboardInsights["performanceTrend"] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    performanceTrend.push({
      date: key,
      label,
      accepted: acceptedMap.get(key) ?? 0,
      clicked: clickMap.get(key) ?? 0,
    });
  }

  // Campaign comparisons & best-performing campaigns
  const campaignRows = allSentCampaigns.map((c) => {
    const accepted = c.stats?.accepted ?? 0;
    const clicked = c.stats?.clicked ?? 0;
    const totalTargeted = c.stats?.totalTargeted ?? 0;
    return {
      id: c._id.toString(),
      projectId: c.projectId.toString(),
      name: c.name,
      status: c.status,
      totalTargeted,
      accepted,
      clicked,
      failed: c.stats?.failed ?? 0,
      expired: c.stats?.expired ?? 0,
      ctrPercent: calculateAcceptedCtrPercent(clicked, accepted),
      reachPercent:
        totalTargeted > 0
          ? Number(((accepted / totalTargeted) * 100).toFixed(1))
          : 0,
    };
  });

  const topCampaigns = [...campaignRows]
    .sort((a, b) => b.ctrPercent - a.ctrPercent || b.accepted - a.accepted)
    .slice(0, 5);

  const lastCampaign = campaignRows[0];
  const bestCampaign = topCampaigns[0];
  const unverifiedProject = projects.find(
    (p) => p.verification?.status !== "verified"
  );

  const recommendations = generateRecommendations({
    hasProjects: projects.length > 0,
    unverifiedProjectId: unverifiedProject?._id.toString(),
    unverifiedProjectName: unverifiedProject?.name,
    activeSubscribers,
    totalCredits: wallet.totalCredits,
    lastCampaign,
    bestCampaign,
  });

  const creditForecast = computeCreditForecast({
    totalCredits: wallet.totalCredits,
    activeSubscribers,
    creditsUsedLast30Days,
  });

  const growthSources = originAgg.map((row) => ({
    origin: row._id || "Unknown",
    count: row.count,
    sharePercent:
      activeSubscribers > 0
        ? Number(((row.count / activeSubscribers) * 100).toFixed(1))
        : 0,
  }));

  // Browser & device breakdown
  const browserCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  for (const sub of activeSubsDocs) {
    const browserName = sub.browser?.trim() || "Unknown";
    browserCounts.set(browserName, (browserCounts.get(browserName) ?? 0) + 1);
    const device = detectDeviceType(sub.userAgent);
    deviceCounts.set(device, (deviceCounts.get(device) ?? 0) + 1);
  }

  const totalSampled = activeSubsDocs.length;
  const browserBreakdown = Array.from(browserCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      count,
      sharePercent:
        totalSampled > 0 ? Number(((count / totalSampled) * 100).toFixed(1)) : 0,
    }));

  const deviceBreakdown = Array.from(deviceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      name,
      count,
      sharePercent:
        totalSampled > 0 ? Number(((count / totalSampled) * 100).toFixed(1)) : 0,
    }));

  const failureExplanations = failureAgg.map((row) => ({
    ...explainDeliveryFailure(row._id ?? undefined),
    count: row.count,
  }));

  return {
    kpis: {
      activeSubscribers,
      newSubscribers30d,
      subscriberGrowthPercent,
      acceptedLast30d,
      clicksLast30d,
      ctrPercentLast30d,
      totalCredits: wallet.totalCredits,
      freeCredits: wallet.freeCredits,
      paidCredits: wallet.paidCredits,
    },
    performanceTrend,
    recommendations,
    creditForecast,
    topCampaigns,
    growthSources,
    browserBreakdown,
    deviceBreakdown,
    failureExplanations,
  };
}

export interface ScopedAnalyticsResult {
  windowDays: number;
  selectedProjectId: string | null;
  selectedCampaignId: string | null;
  websites: Array<{ id: string; name: string; domain: string }>;
  campaigns: Array<{ id: string; projectId: string; name: string; status: string }>;
  kpis: {
    activeSubscribers: number;
    expiredSubscribers: number;
    unsubscribedCount: number;
    newSubscribers: number;
    campaignsCount: number;
    attempted: number;
    accepted: number;
    failed: number;
    expiredDeliveries: number;
    shown: number;
    clicked: number;
    dismissed: number;
    uniqueClickers: number;
    ctrPercent: number;
    deliveryRatePercent: number;
    creditsCharged: number;
    creditsPerClick: number;
  };
  recentClicks: Array<{
    id: string;
    campaignId: string;
    campaignName: string;
    subscriberId: string | null;
    browser: string;
    device: string;
    origin: string;
    tags: string[];
    clickedAt: string;
  }>;
  trend: Array<{
    date: string;
    label: string;
    accepted: number;
    clicked: number;
    newSubscribers: number;
  }>;
  campaignBreakdown: Array<{
    id: string;
    projectId: string;
    websiteName: string;
    name: string;
    status: string;
    totalTargeted: number;
    accepted: number;
    failed: number;
    expired: number;
    shown: number;
    clicked: number;
    dismissed: number;
    ctrPercent: number;
    reachPercent: number;
    creditsCharged: number;
    createdAt: string;
  }>;
  growthSources: Array<{ origin: string; count: number; sharePercent: number }>;
  browserBreakdown: Array<{ name: string; count: number; sharePercent: number }>;
  deviceBreakdown: Array<{ name: string; count: number; sharePercent: number }>;
  failureExplanations: Array<FailureExplanation & { count: number }>;
  optInFunnel: OptInFunnelStats;
}

export async function getScopedAnalytics(
  userId: string,
  options?: { projectId?: string; campaignId?: string; days?: number }
): Promise<ScopedAnalyticsResult> {
  await connectToDatabase();
  const userObjId = new mongoose.Types.ObjectId(userId);
  const windowDays = [7, 30, 90].includes(options?.days ?? 30)
    ? (options?.days as number)
    : 30;
  const now = new Date();
  const startDate = new Date(now.getTime() - (windowDays - 1) * 24 * 60 * 60 * 1000);
  startDate.setUTCHours(0, 0, 0, 0);

  let projectObjId: mongoose.Types.ObjectId | undefined;
  if (options?.projectId) {
    const owned = await assertProjectOwned(userId, options.projectId);
    projectObjId = owned._id;
  }

  let campaignObjId: mongoose.Types.ObjectId | undefined;
  if (options?.campaignId) {
    const parsedCamp = objectIdSchema.safeParse(options.campaignId);
    if (!parsedCamp.success) {
      throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
    }
    const campDoc = await CampaignModel.findOne({
      _id: parsedCamp.data,
      userId: userObjId,
      ...(projectObjId ? { projectId: projectObjId } : {}),
    })
      .select("_id projectId")
      .lean();
    if (!campDoc) {
      throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
    }
    campaignObjId = campDoc._id;
    if (!projectObjId) {
      projectObjId = campDoc.projectId;
    }
  }

  const subMatch: Record<string, unknown> = { userId: userObjId };
  if (projectObjId) subMatch.projectId = projectObjId;

  const campMatch: Record<string, unknown> = {
    userId: userObjId,
    createdAt: { $gte: startDate },
  };
  if (projectObjId) campMatch.projectId = projectObjId;
  if (campaignObjId) campMatch._id = campaignObjId;

  const delivMatch: Record<string, unknown> = {
    userId: userObjId,
    createdAt: { $gte: startDate },
  };
  if (projectObjId) delivMatch.projectId = projectObjId;
  if (campaignObjId) delivMatch.campaignId = campaignObjId;

  const clickMatch: Record<string, unknown> = {
    userId: userObjId,
    eventType: { $nin: ["impression", "dismiss"] },
    clickedAt: { $gte: startDate },
  };
  if (projectObjId) clickMatch.projectId = projectObjId;
  if (campaignObjId) clickMatch.campaignId = campaignObjId;

  const [
    websites,
    allProjectCampaigns,
    subStatusCounts,
    newSubsInWindow,
    subGrowthRaw,
    campaignsInScope,
    activeSubsDocs,
    originAgg,
    failureAgg,
    acceptedTrendRaw,
    clickTrendRaw,
    uniqueClickersRaw,
    recentClickDocs,
    widgetFunnelRaw,
  ] = await Promise.all([
    ProjectModel.find({ userId: userObjId })
      .sort({ createdAt: -1 })
      .select("_id name domain")
      .lean(),
    CampaignModel.find({
      userId: userObjId,
      ...(projectObjId ? { projectId: projectObjId } : {}),
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("_id projectId name status")
      .lean(),
    SubscriptionModel.aggregate<{ _id: string; count: number }>([
      { $match: subMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    SubscriptionModel.countDocuments({
      ...subMatch,
      status: "active",
      subscribedAt: { $gte: startDate },
    }),
    SubscriptionModel.aggregate<{ _id: string; count: number }>([
      { $match: { ...subMatch, subscribedAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$subscribedAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    CampaignModel.find(campMatch).sort({ createdAt: -1 }).limit(30).lean(),
    SubscriptionModel.find({ ...subMatch, status: "active" })
      .select("browser userAgent")
      .limit(2000)
      .lean(),
    SubscriptionModel.aggregate<{ _id: string; count: number }>([
      { $match: { ...subMatch, status: "active" } },
      { $group: { _id: "$origin", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    DeliveryModel.aggregate<{ _id: string | null; count: number }>([
      { $match: { ...delivMatch, status: { $in: ["failed", "expired"] } } },
      { $group: { _id: "$errorCode", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    DeliveryModel.aggregate<{ _id: string; count: number }>([
      { $match: { ...delivMatch, status: "accepted", acceptedAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$acceptedAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    ClickEventModel.aggregate<{ _id: string; count: number }>([
      { $match: clickMatch },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    ClickEventModel.distinct("subscriptionId", {
      ...clickMatch,
      subscriptionId: { $ne: null },
    }),
    ClickEventModel.find(clickMatch)
      .sort({ clickedAt: -1 })
      .limit(15)
      .populate("subscriptionId", "browser userAgent origin tags")
      .lean(),
    WidgetEventModel.aggregate<{ _id: string; count: number }>([
      {
        $match: {
          userId: userObjId,
          ...(projectObjId ? { projectId: projectObjId } : {}),
          createdAt: { $gte: startDate },
        },
      },
      { $group: { _id: "$eventType", count: { $sum: 1 } } },
    ]),
  ]);

  const websiteNameById = new Map(websites.map((w) => [w._id.toString(), w.name]));
  const subSummary = { active: 0, expired: 0, unsubscribed: 0 };
  for (const row of subStatusCounts) {
    if (row._id === "active" || row._id === "expired" || row._id === "unsubscribed") {
      subSummary[row._id] = row.count;
    }
  }

  let attempted = 0;
  let accepted = 0;
  let failed = 0;
  let expiredDeliveries = 0;
  let shown = 0;
  let clicked = 0;
  let dismissed = 0;
  let creditsCharged = 0;

  const campaignBreakdown = campaignsInScope.map((c) => {
    const t = c.stats?.totalTargeted ?? 0;
    const acc = c.stats?.accepted ?? 0;
    const fail = c.stats?.failed ?? 0;
    const exp = c.stats?.expired ?? 0;
    const shw = c.stats?.shown ?? 0;
    const clk = c.stats?.clicked ?? 0;
    const dsm = c.stats?.dismissed ?? 0;
    const chg = c.creditsCharged ?? 0;

    attempted += t;
    accepted += acc;
    failed += fail;
    expiredDeliveries += exp;
    shown += shw;
    clicked += clk;
    dismissed += dsm;
    creditsCharged += chg;

    return {
      id: c._id.toString(),
      projectId: c.projectId.toString(),
      websiteName: websiteNameById.get(c.projectId.toString()) ?? "Website",
      name: c.name,
      status: c.status,
      totalTargeted: t,
      accepted: acc,
      failed: fail,
      expired: exp,
      shown: shw,
      clicked: clk,
      dismissed: dsm,
      ctrPercent: calculateAcceptedCtrPercent(clk, acc),
      reachPercent: t > 0 ? Number(((acc / t) * 100).toFixed(1)) : 0,
      creditsCharged: chg,
      createdAt: c.createdAt.toISOString(),
    };
  });

  const acceptedMap = new Map(acceptedTrendRaw.map((r) => [r._id, r.count]));
  const clickMap = new Map(clickTrendRaw.map((r) => [r._id, r.count]));
  const subsMap = new Map(subGrowthRaw.map((r) => [r._id, r.count]));

  const trend: ScopedAnalyticsResult["trend"] = [];
  for (let i = windowDays - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const label =
      windowDays <= 7
        ? d.toLocaleDateString("en-US", { weekday: "short" })
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    trend.push({
      date: key,
      label,
      accepted: acceptedMap.get(key) ?? 0,
      clicked: clickMap.get(key) ?? 0,
      newSubscribers: subsMap.get(key) ?? 0,
    });
  }

  const growthSources = originAgg.map((row) => ({
    origin: row._id || "Direct",
    count: row.count,
    sharePercent:
      subSummary.active > 0
        ? Number(((row.count / subSummary.active) * 100).toFixed(1))
        : 0,
  }));

  const browserCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  for (const sub of activeSubsDocs) {
    const browserName = sub.browser?.trim() || "Unknown";
    browserCounts.set(browserName, (browserCounts.get(browserName) ?? 0) + 1);
    const device = detectDeviceType(sub.userAgent);
    deviceCounts.set(device, (deviceCounts.get(device) ?? 0) + 1);
  }

  const totalSampled = activeSubsDocs.length;
  const browserBreakdown = Array.from(browserCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      count,
      sharePercent:
        totalSampled > 0 ? Number(((count / totalSampled) * 100).toFixed(1)) : 0,
    }));

  const deviceBreakdown = Array.from(deviceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      name,
      count,
      sharePercent:
        totalSampled > 0 ? Number(((count / totalSampled) * 100).toFixed(1)) : 0,
    }));

  const failureExplanations = failureAgg.map((row) => ({
    ...explainDeliveryFailure(row._id ?? undefined),
    count: row.count,
  }));

  const campaignNameById = new Map(
    allProjectCampaigns.map((c) => [c._id.toString(), c.name])
  );

  const recentClicks = recentClickDocs.map((doc) => {
    const sub = doc.subscriptionId as unknown as {
      _id?: mongoose.Types.ObjectId;
      browser?: string;
      userAgent?: string;
      origin?: string;
      tags?: string[];
    } | null;

    return {
      id: doc._id.toString(),
      campaignId: doc.campaignId.toString(),
      campaignName: campaignNameById.get(doc.campaignId.toString()) ?? "Campaign",
      subscriberId: sub?._id ? sub._id.toString() : null,
      browser: sub?.browser?.trim() || "Unknown",
      device: detectDeviceType(sub?.userAgent),
      origin: sub?.origin || "Direct",
      tags: Array.isArray(sub?.tags) ? sub.tags : [],
      clickedAt: doc.clickedAt.toISOString(),
    };
  });

  const uniqueClickers = uniqueClickersRaw.length;
  const deliveryRatePercent =
    attempted > 0 ? Number(((accepted / attempted) * 100).toFixed(1)) : 0;
  const creditsPerClick =
    clicked > 0 ? Number((creditsCharged / clicked).toFixed(1)) : 0;

  return {
    windowDays,
    selectedProjectId: projectObjId ? projectObjId.toString() : null,
    selectedCampaignId: campaignObjId ? campaignObjId.toString() : null,
    websites: websites.map((w) => ({
      id: w._id.toString(),
      name: w.name,
      domain: w.domain,
    })),
    campaigns: allProjectCampaigns.map((c) => ({
      id: c._id.toString(),
      projectId: c.projectId.toString(),
      name: c.name,
      status: c.status,
    })),
    kpis: {
      activeSubscribers: subSummary.active,
      expiredSubscribers: subSummary.expired,
      unsubscribedCount: subSummary.unsubscribed,
      newSubscribers: newSubsInWindow,
      campaignsCount: campaignsInScope.length,
      attempted,
      accepted,
      failed,
      expiredDeliveries,
      shown,
      clicked,
      dismissed,
      uniqueClickers,
      ctrPercent: calculateAcceptedCtrPercent(clicked, accepted),
      deliveryRatePercent,
      creditsCharged,
      creditsPerClick,
    },
    recentClicks,
    trend,
    campaignBreakdown,
    growthSources,
    browserBreakdown,
    deviceBreakdown,
    failureExplanations,
    optInFunnel: buildOptInFunnel(widgetFunnelRaw),
  };
}
