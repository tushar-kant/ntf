import mongoose, { Schema, type Document, type Model } from "mongoose";

export type ApiLogSource = "sdk" | "api" | "webhook" | "diagnostic";

export interface IApiLog extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId?: mongoose.Types.ObjectId;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  source: ApiLogSource;
  errorCode?: string;
  detail?: string;
  createdAt: Date;
}

const apiLogSchema = new Schema<IApiLog>(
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
      index: true,
    },
    method: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    endpoint: {
      type: String,
      required: true,
      trim: true,
    },
    statusCode: {
      type: Number,
      required: true,
    },
    durationMs: {
      type: Number,
      default: 0,
    },
    source: {
      type: String,
      enum: ["sdk", "api", "webhook", "diagnostic"],
      default: "api",
      required: true,
    },
    errorCode: {
      type: String,
      trim: true,
    },
    detail: {
      type: String,
      trim: true,
      maxlength: 400,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

apiLogSchema.index({ userId: 1, createdAt: -1 });
apiLogSchema.index({ userId: 1, projectId: 1, statusCode: 1, createdAt: -1 });

if (process.env.NODE_ENV === "development" && mongoose.models.ApiLog) {
  delete mongoose.models.ApiLog;
}

export const ApiLogModel: Model<IApiLog> =
  mongoose.models.ApiLog || mongoose.model<IApiLog>("ApiLog", apiLogSchema);
