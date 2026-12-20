import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { SubscriptionStatus } from "@/types";

export interface ISubscription extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  endpoint: string;
  endpointHash: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  status: SubscriptionStatus;
  origin: string;
  deviceId?: string;
  lastActiveIp?: string;
  userAgent?: string;
  browser?: string;
  timezone?: string;
  tags: string[];
  attributes?: Record<string, string>;
  subscribedAt: Date;
  lastSeenAt?: Date;
  unsubscribedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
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
    endpoint: {
      type: String,
      required: true,
      select: false,
    },
    endpointHash: {
      type: String,
      required: true,
    },
    keys: {
      p256dh: {
        type: String,
        required: true,
        select: false,
      },
      auth: {
        type: String,
        required: true,
        select: false,
      },
    },
    status: {
      type: String,
      enum: ["active", "expired", "unsubscribed"],
      default: "active",
      required: true,
    },
    origin: {
      type: String,
      required: true,
    },
    deviceId: {
      type: String,
      trim: true,
    },
    lastActiveIp: {
      type: String,
      trim: true,
      maxlength: 64,
    },
    userAgent: {
      type: String,
    },
    browser: {
      type: String,
    },
    timezone: {
      type: String,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    attributes: {
      type: Map,
      of: String,
      default: {},
    },
    subscribedAt: {
      type: Date,
      default: () => new Date(),
      required: true,
    },
    lastSeenAt: {
      type: Date,
    },
    unsubscribedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

subscriptionSchema.index({ projectId: 1, endpointHash: 1 }, { unique: true });
subscriptionSchema.index({ projectId: 1, deviceId: 1 }, { sparse: true });
subscriptionSchema.index({ projectId: 1, status: 1 });

export const SubscriptionModel: Model<ISubscription> =
  mongoose.models.Subscription ||
  mongoose.model<ISubscription>("Subscription", subscriptionSchema);
