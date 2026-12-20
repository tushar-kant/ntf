import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ProjectStatus, VerificationMethod, VerificationStatus } from "@/types";

export type IntegrationFramework =
  | "nextjs"
  | "react"
  | "vue"
  | "wordpress"
  | "php"
  | "shopify"
  | "html"
  | "other";

export interface IProjectOnboarding {
  framework: IntegrationFramework;
  currentStep: number;
  completedSteps: number[];
  testNotificationsUsed: number;
  lastDiagnosticsAt?: Date;
  completedAt?: Date;
}

export type WidgetStyle = "bell" | "banner" | "card";
export type WidgetPosition = "bottom-right" | "bottom-left" | "top";

export interface IProjectOptInWidget {
  enabled: boolean;
  style: WidgetStyle;
  position: WidgetPosition;
  promptText: string;
  buttonText: string;
  accentColor: string;
  delaySeconds: number;
  repromptHours: number;
}

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  domain: string;
  publicProjectId: string;
  secretKeyHash: string;
  verification: {
    status: VerificationStatus;
    method: VerificationMethod;
    tokenHash?: string;
    encryptedToken?: string;
    verifiedAt?: Date;
  };
  vapid: {
    publicKey?: string;
    encryptedPrivateKey?: string;
  };
  onboarding?: IProjectOnboarding;
  optInWidget?: IProjectOptInWidget;
  isSandbox: boolean;
  webhook?: {
    url?: string;
    encryptedSecret?: string;
    events: string[];
    enabled: boolean;
  };
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    domain: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    publicProjectId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    secretKeyHash: {
      type: String,
      required: true,
      select: false,
    },
    verification: {
      status: {
        type: String,
        enum: ["pending", "verified", "failed"],
        default: "pending",
        required: true,
      },
      method: {
        type: String,
        enum: ["dns", "file"],
        default: "dns",
        required: true,
      },
      tokenHash: {
        type: String,
        select: false,
      },
      encryptedToken: {
        type: String,
        select: false,
      },
      verifiedAt: {
        type: Date,
      },
    },
    vapid: {
      publicKey: {
        type: String,
      },
      encryptedPrivateKey: {
        type: String,
        select: false,
      },
    },
    onboarding: {
      framework: {
        type: String,
        enum: ["nextjs", "react", "vue", "wordpress", "php", "shopify", "html", "other"],
        default: "nextjs",
      },
      currentStep: {
        type: Number,
        default: 1,
        min: 1,
        max: 6,
      },
      completedSteps: {
        type: [Number],
        default: [],
      },
      testNotificationsUsed: {
        type: Number,
        default: 0,
        min: 0,
      },
      lastDiagnosticsAt: {
        type: Date,
      },
      completedAt: {
        type: Date,
      },
    },
    optInWidget: {
      enabled: { type: Boolean, default: true },
      style: {
        type: String,
        enum: ["bell", "banner", "card"],
        default: "bell",
      },
      position: {
        type: String,
        enum: ["bottom-right", "bottom-left", "top"],
        default: "bottom-right",
      },
      promptText: {
        type: String,
        default: "Get instant updates & alerts!",
        maxlength: 120,
      },
      buttonText: {
        type: String,
        default: "Allow Notifications",
        maxlength: 40,
      },
      accentColor: {
        type: String,
        default: "#4f46e5",
      },
      delaySeconds: {
        type: Number,
        default: 3,
        min: 0,
        max: 60,
      },
      repromptHours: {
        type: Number,
        default: 24,
        min: 0,
        max: 720,
      },
    },
    isSandbox: {
      type: Boolean,
      default: false,
      required: true,
    },
    webhook: {
      url: {
        type: String,
        trim: true,
      },
      encryptedSecret: {
        type: String,
        select: false,
      },
      events: {
        type: [String],
        default: ["subscription.created", "campaign.completed"],
      },
      enabled: {
        type: Boolean,
        default: false,
      },
    },
    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ userId: 1, domain: 1 }, { unique: true });

if (process.env.NODE_ENV === "development" && mongoose.models.Project) {
  delete mongoose.models.Project;
}

export const ProjectModel: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>("Project", projectSchema);
