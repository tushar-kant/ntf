import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { JobStatus } from "@/types";

export interface IJob extends Document {
  _id: mongoose.Types.ObjectId;
  type: "send_campaign" | "send_automation";
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  campaignId?: mongoose.Types.ObjectId;
  automationId?: mongoose.Types.ObjectId;
  subscriptionId?: mongoose.Types.ObjectId;
  status: JobStatus;
  runAt: Date;
  lockedAt?: Date;
  lockOwner?: string;
  attempts: number;
  maxAttempts: number;
  lastErrorCode?: string;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    type: {
      type: String,
      enum: ["send_campaign", "send_automation"],
      default: "send_campaign",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
    },
    automationId: {
      type: Schema.Types.ObjectId,
      ref: "Automation",
    },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
      required: true,
    },
    runAt: {
      type: Date,
      default: () => new Date(),
      required: true,
    },
    lockedAt: { type: Date },
    lockOwner: { type: String },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: 1,
      required: true,
    },
    lastErrorCode: { type: String },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ status: 1, runAt: 1 });

if (process.env.NODE_ENV === "development" && mongoose.models.Job) {
  delete mongoose.models.Job;
}

export const JobModel: Model<IJob> =
  mongoose.models.Job || mongoose.model<IJob>("Job", jobSchema);
