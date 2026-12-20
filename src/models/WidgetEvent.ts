import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { WidgetStyle } from "@/models/Project";

export type WidgetFunnelEventType =
  | "impression"
  | "accepted"
  | "rejected"
  | "dismissed";

export interface IWidgetEvent extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  eventType: WidgetFunnelEventType;
  widgetStyle: WidgetStyle;
  deviceId?: string;
  createdAt: Date;
}

const widgetEventSchema = new Schema<IWidgetEvent>({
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
  eventType: {
    type: String,
    enum: ["impression", "accepted", "rejected", "dismissed"],
    required: true,
  },
  widgetStyle: {
    type: String,
    enum: ["bell", "banner", "card"],
    default: "bell",
    required: true,
  },
  deviceId: {
    type: String,
    trim: true,
    maxlength: 128,
  },
  createdAt: {
    type: Date,
    default: () => new Date(),
    required: true,
  },
});

widgetEventSchema.index({ projectId: 1, createdAt: -1 });
widgetEventSchema.index({ userId: 1, createdAt: -1 });
widgetEventSchema.index({ projectId: 1, eventType: 1, createdAt: -1 });

export const WidgetEventModel: Model<IWidgetEvent> =
  mongoose.models.WidgetEvent ||
  mongoose.model<IWidgetEvent>("WidgetEvent", widgetEventSchema);
