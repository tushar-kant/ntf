export type DeviceCategory = "Desktop" | "Mobile" | "Tablet" | "Unknown";

export function detectDeviceType(userAgent?: string): DeviceCategory {
  if (!userAgent) return "Unknown";
  const ua = userAgent.toLowerCase();
  if (/(ipad|tablet|playbook|silk)|(android(?!.*mobile))/i.test(ua)) {
    return "Tablet";
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    return "Mobile";
  }
  if (/windows|macintosh|linux|cros|x11/i.test(ua)) {
    return "Desktop";
  }
  return "Unknown";
}

export interface FailureExplanation {
  code: string;
  title: string;
  explanation: string;
  action: string;
}

export function explainDeliveryFailure(errorCode?: string): FailureExplanation {
  const code = errorCode || "PUSH_SEND_FAILED";
  switch (code) {
    case "PUSH_GONE":
      return {
        code,
        title: "Subscription Expired (HTTP 410)",
        explanation:
          "The subscriber revoked notification permission or cleared browser data. NotifyBuff automatically marks these expired and refunds unused credits.",
        action: "No action needed — expired tokens are cleaned up automatically.",
      };
    case "PUSH_NOT_FOUND":
      return {
        code,
        title: "Endpoint Not Found (HTTP 404)",
        explanation:
          "The browser push service no longer recognizes this subscription endpoint. Unused credits were refunded.",
        action: "No action needed — stale endpoints are removed from active targeting.",
      };
    case "PUSH_RATE_LIMITED":
      return {
        code,
        title: "Push Provider Rate Limit (HTTP 429)",
        explanation:
          "The browser push service temporarily throttled requests during a high-volume burst.",
        action: "Retry the campaign or space out large sends.",
      };
    case "PUSH_PROVIDER_ERROR":
      return {
        code,
        title: "Push Service Temporary Error (HTTP 5xx)",
        explanation:
          "FCM, Mozilla, or Apple Push servers experienced a transient outage.",
        action: "The worker retries transient errors automatically with backoff.",
      };
    case "PUSH_REJECTED":
      return {
        code,
        title: "Push Payload Rejected (HTTP 4xx)",
        explanation:
          "The push service rejected the request—often caused by mismatched VAPID keys or an oversized payload.",
        action: "Run the Setup Checker on your website to confirm VAPID configuration.",
      };
    default:
      return {
        code,
        title: "Delivery Failed",
        explanation:
          "The push request could not be completed by the browser push service.",
        action: "Inspect individual delivery attempts in campaign diagnostics.",
      };
  }
}

export interface CreditForecast {
  totalCredits: number;
  activeSubscribers: number;
  creditsUsedLast30Days: number;
  estimatedFullSendsRemaining: number | null;
  avgDailyBurn: number;
  estimatedDaysRemaining: number | null;
}

export function computeCreditForecast(input: {
  totalCredits: number;
  activeSubscribers: number;
  creditsUsedLast30Days: number;
}): CreditForecast {
  const { totalCredits, activeSubscribers, creditsUsedLast30Days } = input;
  const estimatedFullSendsRemaining =
    activeSubscribers > 0 ? Math.floor(totalCredits / activeSubscribers) : null;
  const avgDailyBurn = Number((creditsUsedLast30Days / 30).toFixed(1));
  const estimatedDaysRemaining =
    avgDailyBurn > 0 ? Math.floor(totalCredits / avgDailyBurn) : null;

  return {
    totalCredits,
    activeSubscribers,
    creditsUsedLast30Days,
    estimatedFullSendsRemaining,
    avgDailyBurn,
    estimatedDaysRemaining,
  };
}

export interface ActionRecommendation {
  id: string;
  severity: "warning" | "info" | "success";
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}

export function generateRecommendations(input: {
  hasProjects: boolean;
  unverifiedProjectId?: string;
  unverifiedProjectName?: string;
  activeSubscribers: number;
  totalCredits: number;
  lastCampaign?: {
    id: string;
    projectId: string;
    name: string;
    totalTargeted: number;
    accepted: number;
    failed: number;
    expired: number;
    clicked: number;
  };
  bestCampaign?: {
    id: string;
    projectId: string;
    name: string;
    ctrPercent: number;
    accepted: number;
  };
}): ActionRecommendation[] {
  const recs: ActionRecommendation[] = [];

  if (!input.hasProjects) {
    recs.push({
      id: "connect-first-site",
      severity: "info",
      title: "Connect your first website",
      description:
        "Use the 6-step Guided Setup to verify your domain, install the SDK, and send a free test push.",
      ctaLabel: "Start Guided Setup",
      ctaHref: "/dashboard/onboarding",
    });
    return recs;
  }

  if (input.unverifiedProjectId) {
    recs.push({
      id: "verify-domain",
      severity: "warning",
      title: `Verify ${input.unverifiedProjectName || "your website"} before sending`,
      description:
        "Domain verification is required before live campaigns can be dispatched to subscribers.",
      ctaLabel: "Verify Website",
      ctaHref: `/dashboard/websites/${input.unverifiedProjectId}/setup`,
    });
  }

  if (
    input.lastCampaign &&
    (input.lastCampaign.failed > 0 ||
      input.lastCampaign.expired > 0 ||
      input.lastCampaign.accepted < input.lastCampaign.totalTargeted)
  ) {
    recs.push({
      id: "review-last-delivery",
      severity: "warning",
      title: "Your last campaign did not reach all targeted subscribers",
      description: `"${input.lastCampaign.name}" had ${input.lastCampaign.accepted} accepted out of ${input.lastCampaign.totalTargeted} targeted (${input.lastCampaign.failed} failed, ${input.lastCampaign.expired} expired). Review delivery diagnostics before sending again.`,
      ctaLabel: "Review Diagnostics",
      ctaHref: `/dashboard/websites/${input.lastCampaign.projectId}/campaigns/${input.lastCampaign.id}`,
    });
  }

  if (input.activeSubscribers > 0 && input.totalCredits < input.activeSubscribers) {
    recs.push({
      id: "low-credits",
      severity: "warning",
      title: "Available credits are below 1 full campaign send",
      description: `You have ${input.totalCredits.toLocaleString("en-IN")} credits, while a full send to ${input.activeSubscribers.toLocaleString("en-IN")} active subscribers reserves ${input.activeSubscribers.toLocaleString("en-IN")} credits.`,
      ctaLabel: "Top Up Credits",
      ctaHref: "/dashboard/billing",
    });
  }

  if (input.activeSubscribers === 0) {
    recs.push({
      id: "grow-subscribers",
      severity: "info",
      title: "Collect your first push subscribers",
      description:
        "Verify your SDK installation with the Setup Checker or test the opt-in flow on the interactive demo.",
      ctaLabel: "Open Guided Setup",
      ctaHref: "/dashboard/onboarding",
    });
  }

  if (input.bestCampaign && input.bestCampaign.accepted >= 5 && input.bestCampaign.ctrPercent > 0) {
    recs.push({
      id: "replicate-winner",
      severity: "success",
      title: `Replicate your top campaign (${input.bestCampaign.ctrPercent}% accepted-to-click CTR)`,
      description: `"${input.bestCampaign.name}" achieved your highest accepted-to-click rate. Use a similar title and CTA for your next send.`,
      ctaLabel: "View Campaign",
      ctaHref: `/dashboard/websites/${input.bestCampaign.projectId}/campaigns/${input.bestCampaign.id}`,
    });
  }

  if (recs.length === 0) {
    recs.push({
      id: "healthy-status",
      severity: "success",
      title: "Your workspace is healthy and ready to send",
      description:
        "All connected websites are verified and credits are available for your next campaign.",
      ctaLabel: "View Websites",
      ctaHref: "/dashboard/websites",
    });
  }

  return recs;
}
