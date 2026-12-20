import mongoose, { Schema, type Document, type Model } from "mongoose";

export type PushTrackingEventType = "impression" | "click" | "dismiss";

export interface IClickEvent extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  campaignId: mongoose.Types.ObjectId;
  subscriptionId?: mongoose.Types.ObjectId;
  eventType: PushTrackingEventType;
  action?: string;
  clickedAt: Date;
}

const clickEventSchema = new Schema<IClickEvent>({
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
    required: true,
  },
  subscriptionId: {
    type: Schema.Types.ObjectId,
    ref: "Subscription",
  },
  eventType: {
    type: String,
    enum: ["impression", "click", "dismiss"],
    default: "click",
    required: true,
  },
  action: {
    type: String,
    trim: true,
    maxlength: 64,
  },
  clickedAt: {
    type: Date,
    default: () => new Date(),
    required: true,
  },
});

clickEventSchema.index({ campaignId: 1, clickedAt: -1 });
clickEventSchema.index({ campaignId: 1, eventType: 1, clickedAt: -1 });

export const ClickEventModel: Model<IClickEvent> =
  mongoose.models.ClickEvent ||
  mongoose.model<IClickEvent>("ClickEvent", clickEventSchema);
