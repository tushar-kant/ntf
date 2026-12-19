import mongoose, { Schema, type Document, type Model } from "mongoose";

export type PaymentOrderStatus = "pending" | "success" | "failed";

export interface IPaymentOrder extends Document {
  _id: mongoose.Types.ObjectId;
  orderId: string;
  userId: mongoose.Types.ObjectId;
  packId: string;
  amountInr: number;
  creditsToGrant: number;
  status: PaymentOrderStatus;
  gatewayStatus?: string;
  verifiedAmountInr?: number;
  createdAt: Date;
  updatedAt: Date;
}

const paymentOrderSchema = new Schema<IPaymentOrder>(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    packId: {
      type: String,
      required: true,
      trim: true,
    },
    amountInr: {
      type: Number,
      required: true,
      min: 1,
    },
    creditsToGrant: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending",
      required: true,
    },
    gatewayStatus: {
      type: String,
    },
    verifiedAmountInr: {
      type: Number,
    },
  },
  {
    timestamps: true,
  }
);

paymentOrderSchema.index({ userId: 1, createdAt: -1 });

export const PaymentOrderModel: Model<IPaymentOrder> =
  mongoose.models.PaymentOrder ||
  mongoose.model<IPaymentOrder>("PaymentOrder", paymentOrderSchema);
