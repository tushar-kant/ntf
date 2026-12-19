import mongoose, { Schema, type Document, type Model } from "mongoose";

export type CreditLedgerType =
  | "monthly_grant"
  | "purchase"
  | "debit"
  | "refund"
  | "admin_adjustment";

export type CreditFeature =
  | "push_campaign"
  | "email_campaign"
  | "credit_pack"
  | "monthly_allowance"
  | "template"
  | "automation"
  | "admin";

export interface ICreditLedgerEntry extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  projectId?: mongoose.Types.ObjectId;
  campaignId?: mongoose.Types.ObjectId;
  type: CreditLedgerType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  feature: CreditFeature;
  referenceId: string;
  idempotencyKey: string;
  description: string;
  createdAt: Date;
}

const creditLedgerSchema = new Schema<ICreditLedgerEntry>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
    },
    campaignId: {
      type: Schema.Types.ObjectId,
    },
    type: {
      type: String,
      enum: ["monthly_grant", "purchase", "debit", "refund", "admin_adjustment"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    balanceBefore: {
      type: Number,
      required: true,
      min: 0,
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    feature: {
      type: String,
      enum: [
        "push_campaign",
        "email_campaign",
        "credit_pack",
        "monthly_allowance",
        "template",
        "automation",
        "admin",
      ],
      required: true,
    },
    referenceId: {
      type: String,
      required: true,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

creditLedgerSchema.index({ userId: 1, createdAt: -1 });

export const CreditLedgerEntryModel: Model<ICreditLedgerEntry> =
  mongoose.models.CreditLedgerEntry ||
  mongoose.model<ICreditLedgerEntry>("CreditLedgerEntry", creditLedgerSchema);
