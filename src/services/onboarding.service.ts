import { sendNotification } from "web-push";
import { decryptSecret } from "@/lib/crypto";
import { connectToDatabase } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AppError, ErrorCodes } from "@/lib/errors";
import {
  ONBOARDING_STEPS,
  TEST_PUSH_MAX_PER_PROJECT,
} from "@/lib/onboarding";
import { objectIdSchema } from "@/lib/validation";
import { CampaignModel } from "@/models/Campaign";
import {
  ProjectModel,
  type IProject,
  type IntegrationFramework,
} from "@/models/Project";
import { SubscriptionModel } from "@/models/Subscription";

export type CheckStatus = "pass" | "warn" | "fail";

export interface SetupCheckItem {
  id: "https" | "vapid" | "domain_verification" | "service_worker" | "sdk_script";
  label: string;
  status: CheckStatus;
  detail: string;
  troubleshooting?: {
    cause: string;
    fix: string;
  };
}

export interface SetupDiagnosticsResult {
  checkedAt: string;
  overallStatus: "ready" | "needs_attention" | "action_required";
  checks: SetupCheckItem[];
}

export interface OnboardingSummary {
  hasProject: boolean;
  primaryProjectId?: string;
  primaryProjectName?: string;
  primaryProjectDomain?: string;
  publicProjectId?: string;
  framework: IntegrationFramework;
  currentStep: number;
  completedSteps: number[];
  testNotificationsUsed: number;
  testNotificationsLimit: number;
  isComplete: boolean;
  estimatedMinutesRemaining: number;
}

async function assertProjectOwnedWithVapid(userId: string, projectId: string): Promise<IProject> {
  const parsed = objectIdSchema.safeParse(projectId);
  if (!parsed.success) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  await connectToDatabase();
  const project = await ProjectModel.findOne({ _id: parsed.data, userId }).select(
    "+vapid.encryptedPrivateKey"
  );
  if (!project) {
    throw new AppError(ErrorCodes.NOT_FOUND, "Website project not found.", 404);
  }
  return project;
}

function isLocalDomain(domain: string): boolean {
  const host = domain.split(":")[0].toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
}

function deriveCompletedSteps(
  project: IProject,
  hasLaunchedCampaign: boolean
): number[] {
  const set = new Set<number>(project.onboarding?.completedSteps ?? []);
  // Step 1 is complete once a project exists
  set.add(1);
  if (project.onboarding?.framework) {
    set.add(2);
  }
  if (project.verification.status === "verified") {
    set.add(4);
  }
  if ((project.onboarding?.testNotificationsUsed ?? 0) > 0) {
    set.add(5);
  }
  if (hasLaunchedCampaign || project.onboarding?.completedAt) {
    set.add(6);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export async function getOnboardingSummaryForUser(
  userId: string,
  preferredProjectId?: string
): Promise<OnboardingSummary> {
  await connectToDatabase();

  let project: IProject | null = null;
  if (preferredProjectId && objectIdSchema.safeParse(preferredProjectId).success) {
    project = await ProjectModel.findOne({ _id: preferredProjectId, userId });
  }
  if (!project) {
    project = await ProjectModel.findOne({ userId }).sort({ createdAt: -1 });
  }

  if (!project) {
    const totalMinutes = ONBOARDING_STEPS.reduce(
      (sum, step) => sum + step.estimatedMinutes,
      0
    );
    return {
      hasProject: false,
      framework: "nextjs",
      currentStep: 1,
      completedSteps: [],
      testNotificationsUsed: 0,
      testNotificationsLimit: TEST_PUSH_MAX_PER_PROJECT,
      isComplete: false,
      estimatedMinutesRemaining: Math.ceil(totalMinutes),
    };
  }

  const campaignCount = await CampaignModel.countDocuments({
    userId,
    projectId: project._id,
  });

  const completedSteps = deriveCompletedSteps(project, campaignCount > 0);
  const completedSet = new Set(completedSteps);
  const remainingMinutes = ONBOARDING_STEPS.filter(
    (item) => !completedSet.has(item.step)
  ).reduce((sum, item) => sum + item.estimatedMinutes, 0);

  const nextIncomplete =
    ONBOARDING_STEPS.find((item) => !completedSet.has(item.step))?.step ?? 6;

  return {
    hasProject: true,
    primaryProjectId: project._id.toString(),
    primaryProjectName: project.name,
    primaryProjectDomain: project.domain,
    publicProjectId: project.publicProjectId,
    framework: project.onboarding?.framework ?? "nextjs",
    currentStep: project.onboarding?.currentStep ?? nextIncomplete,
    completedSteps,
    testNotificationsUsed: project.onboarding?.testNotificationsUsed ?? 0,
    testNotificationsLimit: TEST_PUSH_MAX_PER_PROJECT,
    isComplete: completedSteps.length >= ONBOARDING_STEPS.length,
    estimatedMinutesRemaining: Math.ceil(remainingMinutes),
  };
}

export async function updateProjectOnboarding(
  userId: string,
  projectId: string,
  updates: {
    framework?: IntegrationFramework;
    currentStep?: number;
    markStepComplete?: number;
    completed?: boolean;
  }
) {
  const project = await assertProjectOwnedWithVapid(userId, projectId);
  const existingSteps = new Set<number>(project.onboarding?.completedSteps ?? [1]);

  if (updates.markStepComplete) {
    existingSteps.add(updates.markStepComplete);
  }
  if (updates.framework) {
    existingSteps.add(2);
  }

  const nextCompleted = Array.from(existingSteps).sort((a, b) => a - b);

  project.onboarding = {
    framework: updates.framework ?? project.onboarding?.framework ?? "nextjs",
    currentStep: updates.currentStep ?? project.onboarding?.currentStep ?? 1,
    completedSteps: nextCompleted,
    testNotificationsUsed: project.onboarding?.testNotificationsUsed ?? 0,
    lastDiagnosticsAt: project.onboarding?.lastDiagnosticsAt,
    completedAt:
      updates.completed || nextCompleted.length >= 6
        ? project.onboarding?.completedAt ?? new Date()
        : project.onboarding?.completedAt,
  };

  await project.save();

  return {
    framework: project.onboarding.framework,
    currentStep: project.onboarding.currentStep,
    completedSteps: project.onboarding.completedSteps,
    testNotificationsUsed: project.onboarding.testNotificationsUsed,
    completedAt: project.onboarding.completedAt?.toISOString(),
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 5000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function runAutomaticSetupCheck(
  userId: string,
  projectId: string
): Promise<SetupDiagnosticsResult> {
  const project = await assertProjectOwnedWithVapid(userId, projectId);
  const local = isLocalDomain(project.domain);
  const baseUrl = local ? `http://${project.domain}` : `https://${project.domain}`;
  const checks: SetupCheckItem[] = [];

  // 1. HTTPS / Domain reachability
  if (local) {
    checks.push({
      id: "https",
      label: "HTTPS & Domain",
      status: "pass",
      detail: `Local development domain (${project.domain}) is allowed for Web Push testing.`,
    });
  } else {
    try {
      const res = await fetchWithTimeout(baseUrl, 5000);
      if (res.ok || res.status < 500) {
        checks.push({
          id: "https",
          label: "HTTPS & Domain",
          status: "pass",
          detail: `${baseUrl} responded over HTTPS (HTTP ${res.status}).`,
        });
      } else {
        checks.push({
          id: "https",
          label: "HTTPS & Domain",
          status: "warn",
          detail: `${baseUrl} returned HTTP ${res.status}.`,
          troubleshooting: {
            cause: "Your origin server returned a 5xx error during the HTTPS check.",
            fix: "Confirm your site is live and healthy over HTTPS before testing push opt-in.",
          },
        });
      }
    } catch {
      checks.push({
        id: "https",
        label: "HTTPS & Domain",
        status: "fail",
        detail: `Could not reach ${baseUrl} over HTTPS.`,
        troubleshooting: {
          cause: "The domain is unreachable or does not have a valid SSL/TLS certificate.",
          fix: "Ensure your DNS points to your host and HTTPS is enabled (browsers block Web Push on non-HTTPS origins).",
        },
      });
    }
  }

  // 2. VAPID configuration
  if (project.vapid?.publicKey) {
    checks.push({
      id: "vapid",
      label: "VAPID Keys",
      status: "pass",
      detail: "Project VAPID key pair is generated and encrypted at rest.",
    });
  } else {
    checks.push({
      id: "vapid",
      label: "VAPID Keys",
      status: "fail",
      detail: "VAPID public key is missing on this project.",
      troubleshooting: {
        cause: "Project VAPID keys were not initialized.",
        fix: "Create a new project or contact support to regenerate VAPID keys.",
      },
    });
  }

  // 3. Domain verification
  if (project.verification.status === "verified") {
    checks.push({
      id: "domain_verification",
      label: "Domain Verification",
      status: "pass",
      detail: "Website ownership is verified.",
    });
  } else {
    checks.push({
      id: "domain_verification",
      label: "Domain Verification",
      status: "warn",
      detail: "Domain ownership is not verified yet.",
      troubleshooting: {
        cause: "You haven't verified domain ownership via DNS TXT or .well-known file.",
        fix: "Click 'Verify Domain Now' below after adding the DNS TXT record or verification file (localhost verifies automatically).",
      },
    });
  }

  // 4. Service Worker check
  if (local) {
    checks.push({
      id: "service_worker",
      label: "Service Worker (/notifybuff-sw.js)",
      status: "warn",
      detail: "Localhost cannot be fetched from the cloud server. Verify /notifybuff-sw.js opens in your browser.",
      troubleshooting: {
        cause: "Cloud diagnostics cannot reach your local machine's localhost port.",
        fix: `Open http://${project.domain}/notifybuff-sw.js in your browser—it should show JavaScript, not a 404 page.`,
      },
    });
  } else {
    try {
      const swRes = await fetchWithTimeout(`${baseUrl}/notifybuff-sw.js`, 5000);
      const ct = swRes.headers.get("content-type") || "";
      if (swRes.ok && (ct.includes("javascript") || ct.includes("ecmascript") || ct.includes("text/plain"))) {
        checks.push({
          id: "service_worker",
          label: "Service Worker (/notifybuff-sw.js)",
          status: "pass",
          detail: "Service worker is live and serving JavaScript at /notifybuff-sw.js.",
        });
      } else {
        checks.push({
          id: "service_worker",
          label: "Service Worker (/notifybuff-sw.js)",
          status: "fail",
          detail: `Expected 200 JS at ${baseUrl}/notifybuff-sw.js, got HTTP ${swRes.status}.`,
          troubleshooting: {
            cause: "The service worker file is missing from your site root or returning an HTML 404 page.",
            fix: "Place notifybuff-sw.js in your public/ (or web root) folder so it is served directly at /notifybuff-sw.js.",
          },
        });
      }
    } catch {
      checks.push({
        id: "service_worker",
        label: "Service Worker (/notifybuff-sw.js)",
        status: "fail",
        detail: `Failed to fetch ${baseUrl}/notifybuff-sw.js.`,
        troubleshooting: {
          cause: "Network timeout or blocked request when checking /notifybuff-sw.js.",
          fix: "Ensure /notifybuff-sw.js is publicly accessible without authentication or WAF blocks.",
        },
      });
    }
  }

  // 5. SDK Script detection
  if (local) {
    checks.push({
      id: "sdk_script",
      label: "NotifyBuff SDK Script",
      status: "warn",
      detail: "Localhost HTML cannot be inspected remotely. Confirm sdk.js loads in DevTools → Network.",
      troubleshooting: {
        cause: "Cloud diagnostics cannot inspect localhost.",
        fix: `Include <script src=".../sdk.js" data-project-id="${project.publicProjectId}"> and check DevTools Network tab.`,
      },
    });
  } else {
    try {
      const htmlRes = await fetchWithTimeout(baseUrl, 5000);
      const html = htmlRes.ok ? await htmlRes.text() : "";
      const hasSdk =
        html.includes("sdk.js") || html.includes(project.publicProjectId);
      if (hasSdk) {
        checks.push({
          id: "sdk_script",
          label: "NotifyBuff SDK Script",
          status: "pass",
          detail: `Detected NotifyBuff SDK (${project.publicProjectId}) on ${baseUrl}.`,
        });
      } else {
        checks.push({
          id: "sdk_script",
          label: "NotifyBuff SDK Script",
          status: "warn",
          detail: `Did not see ${project.publicProjectId} in initial HTML of ${baseUrl}.`,
          troubleshooting: {
            cause: "The script may not be added yet, or your app injects scripts client-side (SPA).",
            fix: `Ensure the <script data-project-id="${project.publicProjectId}"> tag is in your root layout/HTML and redeploy.`,
          },
        });
      }
    } catch {
      checks.push({
        id: "sdk_script",
        label: "NotifyBuff SDK Script",
        status: "warn",
        detail: `Could not inspect HTML of ${baseUrl}.`,
        troubleshooting: {
          cause: "Homepage timed out or blocked automated requests.",
          fix: "Verify in your browser DevTools → Network that sdk.js loads with status 200.",
        },
      });
    }
  }

  const hasFail = checks.some((c) => c.status === "fail");
  const hasWarn = checks.some((c) => c.status === "warn");

  const existingSteps = new Set<number>(project.onboarding?.completedSteps ?? [1]);
  if (!hasFail) {
    existingSteps.add(3);
  }
  if (!hasFail && project.verification.status === "verified") {
    existingSteps.add(4);
  }

  project.onboarding = {
    framework: project.onboarding?.framework ?? "nextjs",
    currentStep: project.onboarding?.currentStep ?? 4,
    completedSteps: Array.from(existingSteps).sort((a, b) => a - b),
    testNotificationsUsed: project.onboarding?.testNotificationsUsed ?? 0,
    lastDiagnosticsAt: new Date(),
    completedAt: project.onboarding?.completedAt,
  };
  await project.save();

  return {
    checkedAt: new Date().toISOString(),
    overallStatus: hasFail
      ? "action_required"
      : hasWarn
        ? "needs_attention"
        : "ready",
    checks,
  };
}

export async function sendFreeTestPush(
  userId: string,
  projectId: string,
  input: {
    title?: string;
    body?: string;
    destinationUrl?: string;
    subscription?: {
      endpoint: string;
      keys: { p256dh: string; auth: string };
    };
  }
) {
  const project = await assertProjectOwnedWithVapid(userId, projectId);
  const used = project.onboarding?.testNotificationsUsed ?? 0;

  if (used >= TEST_PUSH_MAX_PER_PROJECT) {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      `Free test mode limit (${TEST_PUSH_MAX_PER_PROJECT} test notifications per project) reached. Launch a campaign to send more.`,
      429
    );
  }

  if (!project.vapid?.publicKey || !project.vapid?.encryptedPrivateKey) {
    throw new AppError(
      ErrorCodes.INTERNAL_ERROR,
      "Project VAPID keys are not configured.",
      500
    );
  }

  let targetSub = input.subscription;
  if (!targetSub) {
    const latestSub = await SubscriptionModel.findOne({
      projectId: project._id,
      userId,
      status: "active",
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!latestSub) {
      throw new AppError(
        ErrorCodes.VALIDATION_ERROR,
        "No active test subscription found yet. Allow notifications in your browser first or subscribe via your site.",
        400
      );
    }

    targetSub = {
      endpoint: latestSub.endpoint,
      keys: {
        p256dh: latestSub.keys.p256dh,
        auth: latestSub.keys.auth,
      },
    };
  }

  const { VAPID_SUBJECT, NEXT_PUBLIC_APP_URL } = getServerEnv();
  const privateKey = decryptSecret(project.vapid.encryptedPrivateKey);
  const destinationUrl =
    input.destinationUrl?.trim() ||
    (isLocalDomain(project.domain)
      ? `http://${project.domain}`
      : `https://${project.domain}`);

  const payload = JSON.stringify({
    title: input.title?.trim() || `Test Push from ${project.name}`,
    body:
      input.body?.trim() ||
      "Your NotifyBuff integration is working! (Free test mode — 0 credits used)",
    url: destinationUrl,
    deliveryId: `test_${Date.now()}`,
    campaignId: "test_mode",
    clickEndpoint: `${NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")}/api/sdk/click`,
  });

  try {
    await sendNotification(
      {
        endpoint: targetSub.endpoint,
        keys: targetSub.keys,
      },
      payload,
      {
        vapidDetails: {
          subject: VAPID_SUBJECT || "mailto:admin@notifybuff.com",
          publicKey: project.vapid.publicKey,
          privateKey,
        },
        TTL: 60,
      }
    );
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: number }).statusCode)
        : undefined;
    throw new AppError(
      ErrorCodes.VALIDATION_ERROR,
      statusCode === 410 || statusCode === 404
        ? "That browser push subscription has expired. Re-subscribe and try again."
        : "Push service rejected the test notification. Verify your VAPID keys and HTTPS setup.",
      400
    );
  }

  const existingSteps = new Set<number>(project.onboarding?.completedSteps ?? [1]);
  existingSteps.add(5);

  project.onboarding = {
    framework: project.onboarding?.framework ?? "nextjs",
    currentStep: Math.max(project.onboarding?.currentStep ?? 5, 5),
    completedSteps: Array.from(existingSteps).sort((a, b) => a - b),
    testNotificationsUsed: used + 1,
    lastDiagnosticsAt: project.onboarding?.lastDiagnosticsAt,
    completedAt: project.onboarding?.completedAt,
  };
  await project.save();

  return {
    sent: true,
    creditsCharged: 0,
    testNotificationsUsed: project.onboarding.testNotificationsUsed,
    testNotificationsRemaining:
      TEST_PUSH_MAX_PER_PROJECT - project.onboarding.testNotificationsUsed,
  };
}
