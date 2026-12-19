import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAbuseReport extends Document {
  _id: mongoose.Types.ObjectId;
  domain: string;
  reporterEmail?: string;
  reason: string;
  details: string;
  status: "open" | "reviewed" | "resolved";
  createdAt: Date;
  updatedAt: Date;
}

const abuseReportSchema = new Schema<IAbuseReport>(
  {
    domain: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 253,
    },
    reporterEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    details: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    status: {
      type: String,
      enum: ["open", "reviewed", "resolved"],
      default: "open",
      required: true,
    },
  },
  { timestamps: true }
);

abuseReportSchema.index({ status: 1, createdAt: -1 });

if (process.env.NODE_ENV === "development" && mongoose.models.AbuseReport) {
  delete mongoose.models.AbuseReport;
}

export const AbuseReportModel: Model<IAbuseReport> =
  mongoose.models.AbuseReport ||
  mongoose.model<IAbuseReport>("AbuseReport", abuseReportSchema);
