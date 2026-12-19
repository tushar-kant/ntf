import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { DeliveryStatus } from "@/types";

export interface IDelivery extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  campaignId: mongoose.Types.ObjectId;
  subscriptionId: mongoose.Types.ObjectId;
  status: DeliveryStatus;
  providerStatusCode?: number;
  errorCode?: string;
  attempts: number;
  attemptedAt?: Date;
  acceptedAt?: Date;
  createdAt: Date;
}

const deliverySchema = new Schema<IDelivery>(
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
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
    },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "failed", "expired"],
      default: "pending",
      required: true,
    },
    providerStatusCode: { type: Number },
    errorCode: { type: String },
    attempts: {
      type: Number,
      default: 1,
      min: 0,
      required: true,
    },
    attemptedAt: { type: Date },
    acceptedAt: { type: Date },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

deliverySchema.index({ campaignId: 1, status: 1 });

if (process.env.NODE_ENV === "development" && mongoose.models.Delivery) {
  delete mongoose.models.Delivery;
}

export const DeliveryModel: Model<IDelivery> =
  mongoose.models.Delivery || mongoose.model<IDelivery>("Delivery", deliverySchema);
