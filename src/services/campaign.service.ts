import { connectToDatabase } from "@/lib/db";
import { AppError, ErrorCodes } from "@/lib/errors";
import { CREDIT_RATES } from "@/lib/plans";
import { isValidDestinationUrl, objectIdSchema } from "@/lib/validation";
import { CampaignModel, type ICampaign } from "@/models/Campaign";
import { JobModel } from "@/models/Job";
import { ProjectModel } from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";
import { deductCredits, refundCredits } from "@/services/wallet.service";

export interface CampaignDto {
  id: string;
  projectId: string;
  name: string;
  channel: string;
  title: string;
  body: string;
  iconUrl?: string;
  imageUrl?: string;
  destinationUrl: string;
  status: string;
  creditsReserved: number;
  creditsCharged: number;
  stats: {
    totalTargeted: number;
    attempted: number;
    accepted: number;
    failed: number;
    expired: number;
    clicked: number;
  };
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

function toCampaignDto(c: ICampaign): CampaignDto {
  return {
    id: c._id.toString(),
    projectId: c.projectId.toString(),
    name: c.name,
    channel: c.channel,
    title: c.title,
    body: c.body,
    iconUrl: c.iconUrl,
    imageUrl: c.imageUrl,
    destinationUrl: c.destinationUrl,
    status: c.status,
    creditsReserved: c.creditsReserved,
    creditsCharged: c.creditsCharged,
    stats: {
      totalTargeted: c.stats?.totalTargeted ?? 0,
      attempted: c.stats?.attempted ?? 0,
      accepted: c.stats?.accepted ?? 0,
      failed: c.stats?.failed ?? 0,
      expired: c.stats?.expired ?? 0,
      clicked: c.stats?.clicked ?? 0,
    },
    startedAt: c.startedAt?.toISOString(),
    completedAt: c.completedAt?.toISOString(),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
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

export async function listCampaignsForProject(
  userId: string,
  projectId: string
): Promise<CampaignDto[]> {
  const project = await assertProjectOwned(userId, projectId);
  const campaigns = await CampaignModel.find({
    projectId: project._id,
    userId,
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .exec();

  return campaigns.map(toCampaignDto);
}

export async function createCampaignForProject(
  userId: string,
  projectId: string,
  input: {
    name: string;
    title: string;
    body: string;
    destinationUrl: string;
    iconUrl?: string;
    imageUrl?: string;
  }
): Promise<CampaignDto> {
  const project = await assertProjectOwned(userId, projectId);
  const allowLocalhost = process.env.NODE_ENV !== "production";

  if (!isValidDestinationUrl(input.destinationUrl, { allowLocalhost })) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "Destination URL must use HTTPS (localhost HTTP allowed in dev).",
      400
    );
  }

  const campaign = await CampaignModel.create({
    userId,
    projectId: project._id,
    name: input.name.trim(),
    channel: "push",
    title: input.title.trim(),
    body: input.body.trim(),
    iconUrl: input.iconUrl?.trim() || undefined,
    imageUrl: input.imageUrl?.trim() || undefined,
    destinationUrl: input.destinationUrl.trim(),
    status: "draft",
    audience: { type: "all" },
  });

  return toCampaignDto(campaign);
}

export async function getCampaignForProject(
  userId: string,
  projectId: string,
  campaignId: string
): Promise<CampaignDto> {
  const project = await assertProjectOwned(userId, projectId);
  const parsed = objectIdSchema.safeParse(campaignId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  const campaign = await CampaignModel.findOne({
    _id: parsed.data,
    projectId: project._id,
    userId,
  });

  if (!campaign) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  return toCampaignDto(campaign);
}

export async function updateCampaignForProject(
  userId: string,
  projectId: string,
  campaignId: string,
  updates: Partial<{
    name: string;
    title: string;
    body: string;
    destinationUrl: string;
    iconUrl: string;
    imageUrl: string;
  }>
): Promise<CampaignDto> {
  const project = await assertProjectOwned(userId, projectId);
  const parsed = objectIdSchema.safeParse(campaignId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  const campaign = await CampaignModel.findOne({
    _id: parsed.data,
    projectId: project._id,
    userId,
  });

  if (!campaign) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  if (campaign.status !== "draft") {
    throw new AppError(
      ErrorCodes.CONFLICT,
      "Only draft campaigns can be edited.",
      409
    );
  }

  if (updates.name !== undefined) campaign.name = updates.name.trim();
  if (updates.title !== undefined) campaign.title = updates.title.trim();
  if (updates.body !== undefined) campaign.body = updates.body.trim();
  if (updates.destinationUrl !== undefined) {
    campaign.destinationUrl = updates.destinationUrl.trim();
  }
  if (updates.iconUrl !== undefined) {
    campaign.iconUrl = updates.iconUrl.trim() || undefined;
  }
  if (updates.imageUrl !== undefined) {
    campaign.imageUrl = updates.imageUrl.trim() || undefined;
  }

  await campaign.save();
  return toCampaignDto(campaign);
}

export async function sendCampaignForProject(
  userId: string,
  projectId: string,
  campaignId: string
): Promise<CampaignDto> {
  const project = await assertProjectOwned(userId, projectId);

  if (project.status !== "active") {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      "This website project is paused and cannot send campaigns.",
      403
    );
  }

  if (project.verification.status !== "verified") {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      "Verify your website domain before sending campaigns.",
      403
    );
  }

  const parsed = objectIdSchema.safeParse(campaignId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  const campaign = await CampaignModel.findOne({
    _id: parsed.data,
    projectId: project._id,
    userId,
  });

  if (!campaign) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  if (campaign.status !== "draft") {
    throw new AppError(
      ErrorCodes.CONFLICT,
      "Only draft campaigns can be queued for sending.",
      409
    );
  }

  const activeSubscribers = await SubscriptionModel.countDocuments({
    projectId: project._id,
    userId,
    status: "active",
  });

  if (activeSubscribers === 0) {
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      "No active subscribers found for this website.",
      400
    );
  }

  const estimatedCredits = activeSubscribers * CREDIT_RATES.pushRecipient;

  await deductCredits({
    userId,
    credits: estimatedCredits,
    feature: "push_campaign",
    referenceId: campaign._id.toString(),
    projectId: project._id.toString(),
    campaignId: campaign._id.toString(),
    description: `Reserved credits for push campaign "${campaign.name}"`,
  });

  campaign.status = "queued";
  campaign.creditsReserved = estimatedCredits;
  campaign.stats.totalTargeted = activeSubscribers;
  await campaign.save();

  await JobModel.updateOne(
    { idempotencyKey: `send_campaign:${campaign._id.toString()}` },
    {
      $setOnInsert: {
        type: "send_campaign",
        userId: campaign.userId,
        projectId: campaign.projectId,
        campaignId: campaign._id,
        status: "pending",
        runAt: new Date(),
        attempts: 0,
        maxAttempts: 3,
        idempotencyKey: `send_campaign:${campaign._id.toString()}`,
      },
    },
    { upsert: true }
  );

  return toCampaignDto(campaign);
}

export async function cancelCampaignForProject(
  userId: string,
  projectId: string,
  campaignId: string
): Promise<CampaignDto> {
  const project = await assertProjectOwned(userId, projectId);
  const parsed = objectIdSchema.safeParse(campaignId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  const campaign = await CampaignModel.findOne({
    _id: parsed.data,
    projectId: project._id,
    userId,
  });

  if (!campaign) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Campaign not found.", 404);
  }

  if (campaign.status !== "draft" && campaign.status !== "queued") {
    throw new AppError(
      ErrorCodes.CONFLICT,
      "Only draft or queued campaigns can be cancelled.",
      409
    );
  }

  const wasQueued = campaign.status === "queued";
  campaign.status = "cancelled";
  await campaign.save();

  if (wasQueued) {
    await JobModel.updateOne(
      { campaignId: campaign._id, status: "pending" },
      { $set: { status: "failed", lastErrorCode: "CANCELLED" } }
    );

    if (campaign.creditsReserved > 0) {
      await refundCredits({
        userId,
        credits: campaign.creditsReserved,
        feature: "push_campaign",
        referenceId: `cancel:${campaign._id.toString()}`,
        projectId: project._id.toString(),
        campaignId: campaign._id.toString(),
        description: `Refund for cancelled campaign "${campaign.name}"`,
      });
    }
  }

  return toCampaignDto(campaign);
}
