export type UserRole = "user" | "admin";
export type UserStatus = "active" | "suspended";

export type VerificationStatus = "pending" | "verified" | "failed";
export type VerificationMethod = "dns" | "file";
export type ProjectStatus = "active" | "paused";

export type SubscriptionStatus = "active" | "expired" | "unsubscribed";

export type CampaignStatus =
  | "draft"
  | "queued"
  | "sending"
  | "completed"
  | "failed"
  | "cancelled";

export type DeliveryStatus = "pending" | "accepted" | "failed" | "expired";
export type JobStatus = "pending" | "processing" | "completed" | "failed";

export type PlanTier = "free" | "starter" | "growth" | "business";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
