import mongoose, { Schema, type Document, type Model } from "mongoose";

export type AutomationTrigger = "subscriber_joined" | "tag_added" | "custom_event";
export type AutomationStatus = "active" | "paused";

export interface IAutomation extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  name: string;
  trigger: AutomationTrigger;
  triggerTag?: string;
  eventName?: string;
  delayMinutes: number;
  title: string;
  body: string;
  destinationUrl: string;
  iconUrl?: string;
  status: AutomationStatus;
  stats: {
    triggered: number;
    accepted: number;
    failed: number;
    creditsCharged: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const automationSchema = new Schema<IAutomation>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    trigger: {
      type: String,
      enum: ["subscriber_joined", "tag_added", "custom_event"],
      required: true,
    },
    triggerTag: {
      type: String,
      trim: true,
      lowercase: true,
    },
    eventName: {
      type: String,
      trim: true,
      lowercase: true,
    },
    delayMinutes: {
      type: Number,
      default: 0,
      min: 0,
      max: 43200, // up to 30 days
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
    destinationUrl: {
      type: String,
      required: true,
      trim: true,
    },
    iconUrl: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
      required: true,
    },
    stats: {
      triggered: { type: Number, default: 0, min: 0 },
      accepted: { type: Number, default: 0, min: 0 },
      failed: { type: Number, default: 0, min: 0 },
      creditsCharged: { type: Number, default: 0, min: 0 },
    },
  },
  {
    timestamps: true,
  }
);

automationSchema.index({ projectId: 1, trigger: 1, status: 1 });

if (process.env.NODE_ENV === "development" && mongoose.models.Automation) {
  delete mongoose.models.Automation;
}

export const AutomationModel: Model<IAutomation> =
  mongoose.models.Automation ||
  mongoose.model<IAutomation>("Automation", automationSchema);
