import mongoose from "mongoose";
import { sendNotification } from "web-push";
import { decryptSecret } from "@/lib/crypto";
import { connectToDatabase } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { CREDIT_RATES } from "@/lib/plans";
import { CampaignModel } from "@/models/Campaign";
import { DeliveryModel } from "@/models/Delivery";
import { JobModel } from "@/models/Job";
import { ProjectModel } from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";
import { refundCredits } from "@/services/wallet.service";

export function computeRetryDelayMs(attempts: number): number {
  return Math.min(15_000 * Math.pow(2, Math.max(0, attempts)), 300_000);
}

export function normalizePushErrorCode(statusCode?: number): string {
  if (statusCode === 410) return "PUSH_GONE";
  if (statusCode === 404) return "PUSH_NOT_FOUND";
  if (statusCode === 429) return "PUSH_RATE_LIMITED";
  if (statusCode && statusCode >= 500) return "PUSH_PROVIDER_ERROR";
  if (statusCode && statusCode >= 400) return "PUSH_REJECTED";
  return "PUSH_SEND_FAILED";
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function runWorkerBatch(options?: {
  maxJobs?: number;
  batchSize?: number;
  lockOwner?: string;
}) {
  await connectToDatabase();
  const maxJobs = Math.min(options?.maxJobs ?? 5, 20);
  const batchSize = Math.min(options?.batchSize ?? 50, 100);
  const lockOwner = options?.lockOwner ?? `worker-${process.pid}`;
  const { VAPID_SUBJECT, NEXT_PUBLIC_APP_URL } = getServerEnv();
  const vapidSubject = VAPID_SUBJECT || "mailto:admin@notifybuff.local";
  const clickEndpoint = `${NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")}/api/sdk/click`;

  let processedJobs = 0;
  let completedJobs = 0;
  let failedJobs = 0;

  for (let i = 0; i < maxJobs; i += 1) {
    const now = new Date();
    const job = await JobModel.findOneAndUpdate(
      {
        status: "pending",
        runAt: { $lte: now },
      },
      {
        $set: {
          status: "processing",
          lockedAt: now,
          lockOwner,
        },
        $inc: { attempts: 1 },
      },
      {
        sort: { runAt: 1 },
        returnDocument: "after",
      }
    );

    if (!job) {
      break;
    }

    processedJobs += 1;

    try {
      const campaign = await CampaignModel.findById(job.campaignId);
      if (!campaign || campaign.status === "cancelled") {
        job.status = "completed";
        await job.save();
        completedJobs += 1;
        continue;
      }

      const project = await ProjectModel.findById(job.projectId).select(
        "+vapid.encryptedPrivateKey"
      );

      if (
        !project ||
        !project.vapid?.publicKey ||
        !project.vapid?.encryptedPrivateKey
      ) {
        throw new Error("MISSING_VAPID_KEYS");
      }

      const privateKey = decryptSecret(project.vapid.encryptedPrivateKey);

      campaign.status = "sending";
      campaign.startedAt = campaign.startedAt || new Date();
      await campaign.save();

      const payload = JSON.stringify({
        title: campaign.title,
        body: campaign.body,
        icon: campaign.iconUrl,
        image: campaign.imageUrl,
        url: campaign.destinationUrl,
        campaignId: campaign._id.toString(),
        publicProjectId: project.publicProjectId,
        clickEndpoint,
      });

      let attempted = 0;
      let accepted = 0;
      let failed = 0;
      let expired = 0;
      let lastId: mongoose.Types.ObjectId | null = null;

      while (true) {
        const query: Record<string, unknown> = {
          projectId: project._id,
          userId: campaign.userId,
          status: "active",
        };
        if (lastId) {
          query._id = { $gt: lastId };
        }

        const subs = await SubscriptionModel.find(query)
          .select("+endpoint +keys.p256dh +keys.auth")
          .sort({ _id: 1 })
          .limit(batchSize)
          .exec();

        if (subs.length === 0) {
          break;
        }

        lastId = subs[subs.length - 1]._id;

        const chunks = chunkArray(subs, 10);
        for (const chunk of chunks) {
          await Promise.allSettled(
            chunk.map(async (sub) => {
              attempted += 1;
              const attemptedAt = new Date();
              try {
                const res = await sendNotification(
                  {
                    endpoint: sub.endpoint,
                    keys: {
                      p256dh: sub.keys.p256dh,
                      auth: sub.keys.auth,
                    },
                  },
                  payload,
                  {
                    vapidDetails: {
                      subject: vapidSubject,
                      publicKey: project.vapid.publicKey!,
                      privateKey,
                    },
                  }
                );

                accepted += 1;
                await DeliveryModel.create({
                  userId: campaign.userId,
                  projectId: project._id,
                  campaignId: campaign._id,
                  subscriptionId: sub._id,
                  status: "accepted",
                  providerStatusCode: res.statusCode,
                  attempts: 1,
                  attemptedAt,
                  acceptedAt: new Date(),
                });
              } catch (err: unknown) {
                const statusCode =
                  typeof err === "object" &&
                  err !== null &&
                  "statusCode" in err &&
                  typeof (err as { statusCode?: unknown }).statusCode === "number"
                    ? (err as { statusCode: number }).statusCode
                    : undefined;

                const isExpired = statusCode === 404 || statusCode === 410;
                if (isExpired) {
                  expired += 1;
                  await SubscriptionModel.updateOne(
                    { _id: sub._id },
                    { $set: { status: "expired" } }
                  );
                } else {
                  failed += 1;
                }

                await DeliveryModel.create({
                  userId: campaign.userId,
                  projectId: project._id,
                  campaignId: campaign._id,
                  subscriptionId: sub._id,
                  status: isExpired ? "expired" : "failed",
                  providerStatusCode: statusCode,
                  errorCode: normalizePushErrorCode(statusCode),
                  attempts: 1,
                  attemptedAt,
                });
              }
            })
          );
        }
      }

      const creditsCharged = accepted * CREDIT_RATES.pushRecipient;
      const unusedCredits = Math.max(0, campaign.creditsReserved - creditsCharged);

      if (unusedCredits > 0) {
        await refundCredits({
          userId: campaign.userId.toString(),
          credits: unusedCredits,
          feature: "push_campaign",
          referenceId: `unused:${campaign._id.toString()}`,
          projectId: project._id.toString(),
          campaignId: campaign._id.toString(),
          description: `Refund for ${unusedCredits} unaccepted/expired deliveries in "${campaign.name}"`,
        });
      }

      campaign.status = "completed";
      campaign.completedAt = new Date();
      campaign.creditsCharged = creditsCharged;
      campaign.stats.attempted = attempted;
      campaign.stats.accepted = accepted;
      campaign.stats.failed = failed;
      campaign.stats.expired = expired;
      await campaign.save();

      job.status = "completed";
      await job.save();
      completedJobs += 1;
    } catch (err: unknown) {
      const code = err instanceof Error ? err.message.slice(0, 60) : "JOB_FAILED";
      if (job.attempts < job.maxAttempts) {
        job.status = "pending";
        job.runAt = new Date(Date.now() + computeRetryDelayMs(job.attempts));
        job.lastErrorCode = code;
        await job.save();
      } else {
        job.status = "failed";
        job.lastErrorCode = code;
        await job.save();
        failedJobs += 1;

        const campaign = await CampaignModel.findById(job.campaignId);
        if (campaign && campaign.status !== "completed" && campaign.status !== "cancelled") {
          campaign.status = "failed";
          await campaign.save();

          if (campaign.creditsReserved > 0) {
            await refundCredits({
              userId: campaign.userId.toString(),
              credits: campaign.creditsReserved,
              feature: "push_campaign",
              referenceId: `failed:${campaign._id.toString()}`,
              projectId: campaign.projectId.toString(),
              campaignId: campaign._id.toString(),
              description: `Refund for failed campaign "${campaign.name}"`,
            });
          }
        }
      }
    }
  }

  return {
    processedJobs,
    completedJobs,
    failedJobs,
  };
}
