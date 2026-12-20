import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { CampaignStatus } from "@/types";

export interface ICampaignAction {
  action: string;
  title: string;
  url?: string;
}

export interface ICampaignAudience {
  type: "all" | "browser" | "recent" | "tag";
  browser?: string;
  recentDays?: number;
  tag?: string;
}

export interface ICampaign extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  name: string;
  channel: "push" | "email" | "push_and_email";
  title: string;
  body: string;
  iconUrl?: string;
  imageUrl?: string;
  actions?: ICampaignAction[];
  destinationUrl: string;
  status: CampaignStatus;
  audience: ICampaignAudience;
  quietHours?: {
    enabled: boolean;
    startHour: number;
    endHour: number;
  };
  creditsReserved: number;
  creditsCharged: number;
  scheduledAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  stats: {
    totalTargeted: number;
    attempted: number;
    accepted: number;
    failed: number;
    expired: number;
    shown: number;
    clicked: number;
    dismissed: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<ICampaign>(
  {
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
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    channel: {
      type: String,
      enum: ["push", "email", "push_and_email"],
      default: "push",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 240,
    },
    iconUrl: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    actions: {
      type: [
        {
          action: { type: String, required: true, trim: true },
          title: { type: String, required: true, trim: true, maxlength: 40 },
          url: { type: String, trim: true },
        },
      ],
      default: [],
    },
    destinationUrl: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["draft", "queued", "sending", "completed", "failed", "cancelled"],
      default: "draft",
      required: true,
    },
    audience: {
      type: {
        type: String,
        enum: ["all", "browser", "recent", "tag"],
        default: "all",
        required: true,
      },
      browser: {
        type: String,
        trim: true,
      },
      recentDays: {
        type: Number,
        min: 1,
        max: 365,
      },
      tag: {
        type: String,
        trim: true,
        lowercase: true,
      },
    },
    quietHours: {
      enabled: { type: Boolean, default: false },
      startHour: { type: Number, default: 22, min: 0, max: 23 },
      endHour: { type: Number, default: 8, min: 0, max: 23 },
    },
    creditsReserved: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    creditsCharged: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    scheduledAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    stats: {
      totalTargeted: { type: Number, default: 0, min: 0 },
      attempted: { type: Number, default: 0, min: 0 },
      accepted: { type: Number, default: 0, min: 0 },
      failed: { type: Number, default: 0, min: 0 },
      expired: { type: Number, default: 0, min: 0 },
      shown: { type: Number, default: 0, min: 0 },
      clicked: { type: Number, default: 0, min: 0 },
      dismissed: { type: Number, default: 0, min: 0 },
    },
  },
  {
    timestamps: true,
  }
);

campaignSchema.index({ projectId: 1, createdAt: -1 });

if (process.env.NODE_ENV === "development" && mongoose.models.Campaign) {
  delete mongoose.models.Campaign;
}

export const CampaignModel: Model<ICampaign> =
  mongoose.models.Campaign || mongoose.model<ICampaign>("Campaign", campaignSchema);
