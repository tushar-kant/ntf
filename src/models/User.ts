import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { UserRole, UserStatus } from "@/types";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  googleId?: string;
  authProvider: "email" | "google";
  passwordHash?: string;
  role: UserRole;
  status: UserStatus;
  freeCredits: number;
  freeCreditsResetAt: Date;
  paidCredits: number;
  lifetimeCreditsPurchased: number;
  lifetimeCreditsUsed: number;
  emailVerifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },
    authProvider: {
      type: String,
      enum: ["email", "google"],
      default: "email",
      required: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      required: true,
    },
    freeCredits: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    freeCreditsResetAt: {
      type: Date,
      default: () => new Date(),
      required: true,
    },
    paidCredits: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    lifetimeCreditsPurchased: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    lifetimeCreditsUsed: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    emailVerifiedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development" && mongoose.models.User) {
  delete mongoose.models.User;
}

export const UserModel: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
