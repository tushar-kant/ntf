"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Copy,
  Cpu,
  Download,
  FileCode2,
  Globe,
  HelpCircle,
  Layers,
  Loader2,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Terminal,
  Wrench,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  INTEGRATION_FRAMEWORKS,
  ONBOARDING_STEPS,
  TEST_PUSH_MAX_PER_PROJECT,
  getFrameworkInstructions,
  getFrameworkLabel,
  parseWebsiteInput,
} from "@/lib/onboarding";
import { generateWordPressPluginPhp } from "@/lib/widget-helpers";
import type { IntegrationFramework } from "@/models/Project";

interface ProjectItem {
  id: string;
  name: string;
  domain: string;
  publicProjectId: string;
  verificationStatus: string;
  verificationMethod: "dns" | "file";
  framework?: IntegrationFramework;
  vapidPublicKey?: string;
}

interface SetupCheckItem {
  id: string;
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
  troubleshooting?: {
    cause: string;
    fix: string;
  };
}

interface SetupDiagnostics {
  checkedAt: string;
  overallStatus: "ready" | "needs_attention" | "action_required";
  checks: SetupCheckItem[];
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {label}
        </>
      )}
    </Button>
  );
}

function OnboardingWizardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get("projectId") || undefined;
  const requestedStepParam = Number(searchParams.get("step") || "0");

  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(
    initialProjectId
  );
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [framework, setFramework] = useState<IntegrationFramework>("nextjs");
  const [testUsed, setTestUsed] = useState(0);

  // Step 1 state
  const [siteName, setSiteName] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [stepMessage, setStepMessage] = useState<string | null>(null);

  // Step 4 state
  const [checkingSetup, setCheckingSetup] = useState(false);
  const [diagnostics, setDiagnostics] = useState<SetupDiagnostics | null>(null);
  const [verifyingDomain, setVerifyingDomain] = useState(false);

  // Step 5 state
  const [testTitle, setTestTitle] = useState("Hello from NotifyBuff!");
  const [testBody, setTestBody] = useState(
    "This is a free test notification — 0 campaign credits used."
  );
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  // Step 6 state
  const [welcomeName, setWelcomeName] = useState("Welcome Notification");
  const [welcomeTitle, setWelcomeTitle] = useState("Welcome! Thanks for subscribing");
  const [welcomeBody, setWelcomeBody] = useState(
    "You're all set to receive instant updates, offers, and news."
  );
  const [welcomeUrl, setWelcomeUrl] = useState("");
  const [launchingCampaign, setLaunchingCampaign] = useState(false);

  const appOrigin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  const parsedUrl = useMemo(() => parseWebsiteInput(siteUrl), [siteUrl]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const loadState = useCallback(async (preferredId?: string) => {
    setLoading(true);
    try {
      const [projRes, onbRes] = await Promise.all([
        fetch("/api/projects"),
        fetch(
          preferredId
            ? `/api/onboarding/status?projectId=${encodeURIComponent(preferredId)}`
            : "/api/onboarding/status"
        ),
      ]);

      const projJson = (await projRes.json()) as {
        success: boolean;
        data?: { projects: ProjectItem[] };
      };
      const onbJson = (await onbRes.json()) as {
        success: boolean;
        data?: {
          onboarding: {
            hasProject: boolean;
            primaryProjectId?: string;
            framework: IntegrationFramework;
            currentStep: number;
            completedSteps: number[];
            testNotificationsUsed: number;
          };
        };
      };

      const loadedProjects = projJson.data?.projects ?? [];
      setProjects(loadedProjects);

      if (onbJson.success && onbJson.data?.onboarding) {
        const ob = onbJson.data.onboarding;
        const targetId = preferredId || ob.primaryProjectId || loadedProjects[0]?.id;
        setSelectedProjectId(targetId);
        setFramework(ob.framework || "nextjs");
        setCompletedSteps(ob.completedSteps || []);
        setTestUsed(ob.testNotificationsUsed || 0);
        if (
          Number.isInteger(requestedStepParam) &&
          requestedStepParam >= 1 &&
          requestedStepParam <= 6 &&
          (requestedStepParam === 1 || targetId)
        ) {
          setCurrentStep(requestedStepParam);
        } else if (targetId && ob.currentStep > 1) {
          setCurrentStep(ob.currentStep);
        } else if (targetId) {
          setCurrentStep(2);
        }

        const matched = loadedProjects.find((p) => p.id === targetId);
        if (matched) {
          setWelcomeUrl(
            matched.domain.startsWith("localhost")
              ? `http://${matched.domain}`
              : `https://${matched.domain}`
          );
        }
      }
    } catch {
      setStepError("Could not load onboarding state.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState(initialProjectId);
  }, [initialProjectId, loadState]);

  async function saveProgress(updates: {
    framework?: IntegrationFramework;
    currentStep?: number;
    markStepComplete?: number;
    completed?: boolean;
  }) {
    if (!selectedProjectId) return;
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/onboarding`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { onboarding: { completedSteps: number[] } };
      };
      if (json.success && json.data?.onboarding) {
        setCompletedSteps(json.data.onboarding.completedSteps);
      }
    } catch {
      // Non-blocking persistence
    }
  }

  function goToStep(step: number) {
    setStepError(null);
    setStepMessage(null);
    setCurrentStep(step);
    void saveProgress({ currentStep: step });
  }

  async function handleCreateWebsite(e: React.FormEvent) {
    e.preventDefault();
    setStepError(null);
    setStepMessage(null);

    if (!parsedUrl.valid) {
      setStepError(parsedUrl.warning || "Please enter a valid website URL.");
      return;
    }

    setCreatingProject(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: siteName.trim(),
          domain: parsedUrl.domain,
          verificationMethod: "dns",
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { project: ProjectItem };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setStepError(json.error?.message || "Failed to create website.");
        return;
      }

      const created = json.data.project;
      setProjects((prev) => [created, ...prev]);
      setSelectedProjectId(created.id);
      setCompletedSteps((prev) => Array.from(new Set([...prev, 1])));
      setWelcomeUrl(parsedUrl.normalizedUrl);
      setCurrentStep(2);
      setStepMessage(`Connected ${created.name} (${created.domain})!`);
    } catch {
      setStepError("Network error while creating website.");
    } finally {
      setCreatingProject(false);
    }
  }

  async function handleSelectFramework(selected: IntegrationFramework) {
    setFramework(selected);
    setCompletedSteps((prev) => Array.from(new Set([...prev, 2])));
    await saveProgress({
      framework: selected,
      currentStep: 3,
      markStepComplete: 2,
    });
  }

  async function handleRunDiagnostics() {
    if (!selectedProjectId) return;
    setCheckingSetup(true);
    setStepError(null);
    setStepMessage(null);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/check-setup`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { diagnostics: SetupDiagnostics };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setStepError(json.error?.message || "Setup check failed.");
        return;
      }
      setDiagnostics(json.data.diagnostics);
      if (json.data.diagnostics.overallStatus === "ready") {
        setCompletedSteps((prev) => Array.from(new Set([...prev, 3, 4])));
        setStepMessage("All integration checks passed!");
      }
    } catch {
      setStepError("Network error while running setup diagnostics.");
    } finally {
      setCheckingSetup(false);
    }
  }

  async function handleVerifyDomain() {
    if (!selectedProjectId || !activeProject) return;
    setVerifyingDomain(true);
    setStepError(null);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: activeProject.verificationMethod }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { verified: boolean; reason?: string; project: ProjectItem };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setStepError(json.error?.message || "Domain verification failed.");
        return;
      }
      if (json.data.verified) {
        setProjects((prev) =>
          prev.map((p) => (p.id === selectedProjectId ? json.data!.project : p))
        );
        setStepMessage("Domain verified! Re-run the setup check to confirm.");
        void handleRunDiagnostics();
      } else {
        setStepError(
          json.data.reason ||
            "Verification token not detected yet. Check your DNS TXT or .well-known file."
        );
      }
    } catch {
      setStepError("Network error while verifying domain.");
    } finally {
      setVerifyingDomain(false);
    }
  }

  async function handleSendTestPush() {
    if (!selectedProjectId) return;
    setSendingTest(true);
    setStepError(null);
    setTestResult(null);

    try {
      // Try to get a local browser subscription if user is on same origin / SW registered
      let browserSubscription:
        | { endpoint: string; keys: { p256dh: string; auth: string } }
        | undefined;

      if (
        typeof window !== "undefined" &&
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        activeProject?.vapidPublicKey
      ) {
        try {
          const perm = await Notification.requestPermission();
          if (perm === "granted") {
            const reg = await navigator.serviceWorker.register("/notifybuff-sw.js");
            await navigator.serviceWorker.ready;
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
              const padding = "=".repeat(
                (4 - (activeProject.vapidPublicKey.length % 4)) % 4
              );
              const base64 = (activeProject.vapidPublicKey + padding)
                .replace(/-/g, "+")
                .replace(/_/g, "/");
              const rawData = atob(base64);
              const appServerKey = new Uint8Array(rawData.length);
              for (let i = 0; i < rawData.length; i += 1) {
                appServerKey[i] = rawData.charCodeAt(i);
              }
              sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: appServerKey,
              });
            }
            const jsonSub = sub.toJSON();
            if (jsonSub.endpoint && jsonSub.keys?.p256dh && jsonSub.keys?.auth) {
              browserSubscription = {
                endpoint: jsonSub.endpoint,
                keys: {
                  p256dh: jsonSub.keys.p256dh,
                  auth: jsonSub.keys.auth,
                },
              };
            }
          }
        } catch {
          // Fall back to latest stored project subscription
        }
      }

      const res = await fetch(`/api/projects/${selectedProjectId}/test-push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: testTitle,
          body: testBody,
          destinationUrl: welcomeUrl || undefined,
          subscription: browserSubscription,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: {
          sent: boolean;
          testNotificationsUsed: number;
          testNotificationsRemaining: number;
        };
        error?: { message?: string };
      };

      if (!res.ok || !json.success || !json.data) {
        setStepError(json.error?.message || "Failed to send test notification.");
        return;
      }

      setTestUsed(json.data.testNotificationsUsed);
      setCompletedSteps((prev) => Array.from(new Set([...prev, 5])));
      setTestResult(
        `Test notification delivered! (0 credits charged • ${json.data.testNotificationsRemaining} free tests remaining)`
      );
    } catch {
      setStepError("Network error while sending test notification.");
    } finally {
      setSendingTest(false);
    }
  }

  async function handleLaunchWelcomeCampaign(sendNow: boolean) {
    if (!selectedProjectId) return;
    setLaunchingCampaign(true);
    setStepError(null);
    try {
      const createRes = await fetch(`/api/projects/${selectedProjectId}/campaigns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: welcomeName.trim() || "Welcome Notification",
          title: welcomeTitle.trim(),
          body: welcomeBody.trim(),
          destinationUrl: welcomeUrl.trim(),
        }),
      });
      const createJson = (await createRes.json()) as {
        success: boolean;
        data?: { campaign: { id: string } };
        error?: { message?: string };
      };
      if (!createRes.ok || !createJson.success || !createJson.data) {
        setStepError(createJson.error?.message || "Failed to create welcome campaign.");
        return;
      }

      const campaignId = createJson.data.campaign.id;

      if (sendNow) {
        const sendRes = await fetch(
          `/api/projects/${selectedProjectId}/campaigns/${campaignId}/send`,
          { method: "POST" }
        );
        const sendJson = (await sendRes.json()) as {
          success: boolean;
          error?: { message?: string };
        };
        if (!sendRes.ok || !sendJson.success) {
          setStepError(
            sendJson.error?.message ||
              "Campaign saved as draft, but could not send yet (check subscribers or domain verification)."
          );
          await saveProgress({ currentStep: 6, markStepComplete: 6, completed: true });
          return;
        }
      }

      await saveProgress({ currentStep: 6, markStepComplete: 6, completed: true });
      router.push(`/dashboard/websites/${selectedProjectId}/campaigns/${campaignId}`);
    } catch {
      setStepError("Network error while launching welcome campaign.");
    } finally {
      setLaunchingCampaign(false);
    }
  }

  const remainingMinutes = useMemo(() => {
    const done = new Set(completedSteps);
    return Math.ceil(
      ONBOARDING_STEPS.filter((s) => !done.has(s.step)).reduce(
        (sum, s) => sum + s.estimatedMinutes,
        0
      )
    );
  }, [completedSteps]);

  const progressPct = Math.round((completedSteps.length / ONBOARDING_STEPS.length) * 100);
  const currentMeta = ONBOARDING_STEPS[currentStep - 1] ?? ONBOARDING_STEPS[0];
  const instructions = useMemo(
    () =>
      getFrameworkInstructions(
        framework,
        appOrigin,
        activeProject?.publicProjectId || "nb_your_project_id"
      ),
    [framework, appOrigin, activeProject?.publicProjectId]
  );

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-2 py-12 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading guided onboarding...
      </div>
    );
  }

const STEP_ICONS = [Globe, Layers, Terminal, ShieldCheck, BellRing, Rocket] as const;

const FRAMEWORK_META: Record<
  IntegrationFramework,
  { icon: typeof Globe; color: string }
> = {
  wordpress: { icon: FileCode2, color: "bg-blue-50 text-blue-600" },
  nextjs: { icon: Layers, color: "bg-slate-900 text-white" },
  react: { icon: Code2, color: "bg-sky-50 text-sky-600" },
  vue: { icon: Cpu, color: "bg-emerald-50 text-emerald-600" },
  php: { icon: FileCode2, color: "bg-indigo-50 text-indigo-600" },
  shopify: { icon: ShoppingBag, color: "bg-emerald-50 text-emerald-700" },
  html: { icon: Globe, color: "bg-amber-50 text-amber-600" },
  other: { icon: Cpu, color: "bg-violet-50 text-violet-600" },
};

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Clean Top Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200">
            <Compass className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Guided Setup
              </h1>
              <Badge variant="default">{progressPct}% complete</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Connect your website, enable your opt-in bell, and send a free test push in minutes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-600">
          <Clock className="h-4 w-4 text-indigo-600" />
          <span>
            {remainingMinutes > 0
              ? `~${remainingMinutes} min remaining`
              : "Setup complete!"}
          </span>
        </div>
      </div>

      {/* Feedback alerts */}
      {stepError ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{stepError}</span>
        </div>
      ) : null}
      {stepMessage ? (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{stepMessage}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Vertical Stepper Rail */}
        <aside className="lg:col-span-4">
          <Card className="sticky top-20">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-slate-900">
                Setup Checklist ({completedSteps.length}/{ONBOARDING_STEPS.length})
              </CardTitle>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${Math.max(progressPct, 6)}%` }}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {ONBOARDING_STEPS.map((s, idx) => {
                const isDone = completedSteps.includes(s.step);
                const isCurrent = currentStep === s.step;
                const disabled = s.step > 1 && !activeProject;
                const StepIcon = STEP_ICONS[idx] ?? Globe;

                return (
                  <button
                    key={s.step}
                    type="button"
                    disabled={disabled}
                    onClick={() => goToStep(s.step)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      isCurrent
                        ? "border-indigo-600 bg-indigo-50/70 shadow-xs"
                        : isDone
                          ? "border-emerald-200/80 bg-emerald-50/40 hover:bg-emerald-50"
                          : disabled
                            ? "cursor-not-allowed border-transparent bg-slate-50/60 opacity-55"
                            : "border-transparent hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isCurrent
                          ? "bg-indigo-600 text-white"
                          : isDone
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isDone && !isCurrent ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <StepIcon className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-xs font-semibold ${
                          isCurrent
                            ? "text-indigo-950"
                            : isDone
                              ? "text-emerald-950"
                              : "text-slate-700"
                        }`}
                      >
                        {s.step}. {s.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        ~{s.estimatedMinutes} min
                      </p>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </aside>

        {/* Right Active Step Workspace */}
        <div className="lg:col-span-8">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    {(() => {
                      const ActiveIcon = STEP_ICONS[currentStep - 1] ?? Globe;
                      return <ActiveIcon className="h-5 w-5" />;
                    })()}
                  </span>
                  <div>
                    <CardTitle className="text-lg">
                      Step {currentMeta.step}: {currentMeta.title}
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      {currentMeta.description}
                    </CardDescription>
                  </div>
                </div>
                {activeProject ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">
                      <Globe className="h-3.5 w-3.5" />
                      {activeProject.domain}
                    </Badge>
                    <Badge variant="default">{getFrameworkLabel(framework)}</Badge>
                    <Link
                      href={`/dashboard/websites/${activeProject.id}/setup`}
                      className={buttonClassName({ variant: "outline", size: "sm" })}
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      Website Setup
                    </Link>
                  </div>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
          {/* STEP 1: Add your website */}
          {currentStep === 1 && (
            <div className="space-y-5">
              {projects.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Continue with an existing website
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {projects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => {
                          setSelectedProjectId(proj.id);
                          setFramework(proj.framework || "nextjs");
                          setWelcomeUrl(
                            proj.domain.startsWith("localhost")
                              ? `http://${proj.domain}`
                              : `https://${proj.domain}`
                          );
                          goToStep(proj.framework ? 3 : 2);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                          selectedProjectId === proj.id
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {proj.name} ({proj.domain})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleCreateWebsite} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Website Name
                  </label>
                  <input
                    type="text"
                    required
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    placeholder="e.g., My Storefront or Tech Blog"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Website URL
                  </label>
                  <input
                    type="text"
                    required
                    value={siteUrl}
                    onChange={(e) => setSiteUrl(e.target.value)}
                    placeholder="e.g., https://example.com or http://localhost:3000"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />

                  {siteUrl.trim() && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {parsedUrl.valid ? (
                        <>
                          <Badge variant="success">
                            Domain: {parsedUrl.domain}
                          </Badge>
                          {parsedUrl.isLocalhost ? (
                            <Badge variant="default">Localhost Dev Mode</Badge>
                          ) : parsedUrl.isHttps ? (
                            <Badge variant="success">HTTPS Detected</Badge>
                          ) : (
                            <Badge variant="warning">HTTP (HTTPS needed in prod)</Badge>
                          )}
                        </>
                      ) : (
                        <span className="text-amber-700">{parsedUrl.warning}</span>
                      )}
                    </div>
                  )}
                </div>

                <Button type="submit" disabled={creatingProject || !parsedUrl.valid}>
                  {creatingProject ? "Connecting..." : "Connect Website & Continue"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </div>
          )}

          {/* STEP 2: Choose integration method */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {INTEGRATION_FRAMEWORKS.map((fw) => {
                  const selected = framework === fw.id;
                  const meta = FRAMEWORK_META[fw.id];
                  const FwIcon = meta.icon;
                  return (
                    <button
                      key={fw.id}
                      type="button"
                      onClick={() => void handleSelectFramework(fw.id)}
                      className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 ${
                        selected
                          ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                      }`}
                    >
                      <span
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.color}`}
                      >
                        <FwIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{fw.name}</span>
                          <Badge variant={selected ? "default" : "neutral"}>{fw.badge}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{fw.summary}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: Install NotifyBuff */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {instructions.installCommandLabel ||
                      "1. Download & place notifybuff-sw.js at your site root"}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="/notifybuff-sw.js"
                      download="notifybuff-sw.js"
                      className={buttonClassName({ variant: "outline", size: "sm" })}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download notifybuff-sw.js
                    </a>
                    {framework === "wordpress" && activeProject ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const php = generateWordPressPluginPhp(
                            appOrigin,
                            activeProject.publicProjectId
                          );
                          const blob = new Blob([php], { type: "application/x-php" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = "notifybuff-web-push.php";
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download WP Plugin (.php)
                      </Button>
                    ) : null}
                    {instructions.installCommand ? (
                      <CopyButton text={instructions.installCommand} />
                    ) : null}
                  </div>
                </div>
                {instructions.installCommand ? (
                  <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
                    <code>{instructions.installCommand}</code>
                  </pre>
                ) : null}
                <p className="mt-1.5 text-xs text-slate-500">
                  {instructions.swPathNote}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Code2 className="h-3.5 w-3.5 text-indigo-600" />
                    {instructions.codeTitle}
                  </span>
                  <CopyButton text={instructions.codeSnippet} label="Copy Snippet" />
                </div>
                <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
                  <code>{instructions.codeSnippet}</code>
                </pre>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Checklist for {INTEGRATION_FRAMEWORKS.find((f) => f.id === framework)?.name}
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-sm text-slate-700">
                  {instructions.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {/* STEP 4: Verify integration */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={handleRunDiagnostics}
                  disabled={checkingSetup}
                >
                  {checkingSetup ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Checking Website...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Run Automatic Setup Checker
                    </>
                  )}
                </Button>

                {activeProject && activeProject.verificationStatus !== "verified" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleVerifyDomain}
                    disabled={verifyingDomain}
                  >
                    {verifyingDomain ? "Verifying..." : "Verify Domain Now"}
                  </Button>
                )}

                {activeProject && (
                  <Link
                    href={`/dashboard/websites/${activeProject.id}/setup`}
                    className={buttonClassName({ variant: "outline", size: "md" })}
                  >
                    View DNS / File Token
                  </Link>
                )}
              </div>

              {diagnostics ? (
                <div className="space-y-3">
                  {diagnostics.checks.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {item.status === "pass" ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : item.status === "warn" ? (
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" />
                          )}
                          <span className="text-sm font-semibold text-slate-900">
                            {item.label}
                          </span>
                        </div>
                        <Badge
                          variant={
                            item.status === "pass"
                              ? "success"
                              : item.status === "warn"
                                ? "warning"
                                : "error"
                          }
                        >
                          {item.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{item.detail}</p>

                      {item.troubleshooting && (
                        <div className="mt-2.5 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                          <div className="flex items-center gap-1 font-semibold">
                            <Wrench className="h-3.5 w-3.5" />
                            Troubleshooting Assistant
                          </div>
                          <p className="mt-1">
                            <strong>Cause:</strong> {item.troubleshooting.cause}
                          </p>
                          <p className="mt-0.5">
                            <strong>Fix:</strong> {item.troubleshooting.fix}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-500">
                    Here is what the automatic checker will verify on{" "}
                    <span className="font-semibold text-slate-700">
                      {activeProject?.domain || "your website"}
                    </span>
                    :
                  </p>
                  {[
                    {
                      title: "1. HTTPS & Domain Reachability",
                      desc: "Confirms your site is reachable over HTTPS (localhost is allowed in dev).",
                    },
                    {
                      title: "2. VAPID Security Keys",
                      desc: "Verifies your website's encrypted Web Push key pair is active.",
                    },
                    {
                      title: "3. Domain Ownership Verification",
                      desc:
                        activeProject?.verificationStatus === "verified"
                          ? "Already verified! You are cleared to send live campaigns."
                          : "Checks DNS TXT or .well-known file (localhost verifies in 1 click).",
                    },
                    {
                      title: "4. Service Worker (/notifybuff-sw.js)",
                      desc: "Confirms notifybuff-sw.js is accessible at your site root.",
                    },
                    {
                      title: "5. NotifyBuff SDK Script",
                      desc: `Checks that sdk.js with ${activeProject?.publicProjectId || "your Project ID"} is embedded.`,
                    },
                  ].map((preview) => (
                    <div
                      key={preview.title}
                      className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {preview.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {preview.desc}
                        </p>
                      </div>
                      <Badge variant="neutral">Ready</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: Send a test notification */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs text-indigo-900">
                <span>
                  <strong>Free Test Mode:</strong> Test notifications use{" "}
                  <strong>0 campaign credits</strong>.
                </span>
                <Badge variant="default">
                  {testUsed} / {TEST_PUSH_MAX_PER_PROJECT} free tests used
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Test Title
                  </label>
                  <input
                    type="text"
                    value={testTitle}
                    onChange={(e) => setTestTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Test Message
                  </label>
                  <input
                    type="text"
                    value={testBody}
                    onChange={(e) => setTestBody(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={handleSendTestPush}
                  disabled={sendingTest || testUsed >= TEST_PUSH_MAX_PER_PROJECT}
                >
                  {sendingTest ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending Test Push...
                    </>
                  ) : (
                    <>
                      <BellRing className="h-4 w-4" />
                      Send Free Test Notification
                    </>
                  )}
                </Button>

                <Link
                  href="/demo"
                  className={buttonClassName({ variant: "outline", size: "md" })}
                >
                  Open Interactive Demo
                </Link>
              </div>

              {testResult && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  {testResult}
                </div>
              )}
            </div>
          )}

          {/* STEP 6: Launch your first campaign */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Ready-made template: <strong>Welcome Notification</strong>. You can
                launch it right away or save it as a draft.
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Campaign Name
                  </label>
                  <input
                    type="text"
                    value={welcomeName}
                    onChange={(e) => setWelcomeName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Destination URL
                  </label>
                  <input
                    type="url"
                    value={welcomeUrl}
                    onChange={(e) => setWelcomeUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Notification Title
                </label>
                <input
                  type="text"
                  value={welcomeTitle}
                  onChange={(e) => setWelcomeTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Notification Body
                </label>
                <textarea
                  rows={2}
                  value={welcomeBody}
                  onChange={(e) => setWelcomeBody(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={() => void handleLaunchWelcomeCampaign(true)}
                  disabled={launchingCampaign}
                >
                  <Rocket className="h-4 w-4" />
                  {launchingCampaign ? "Launching..." : "Launch Welcome Campaign"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleLaunchWelcomeCampaign(false)}
                  disabled={launchingCampaign}
                >
                  Save as Draft &amp; Finish
                </Button>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={currentStep <= 1}
              onClick={() => goToStep(Math.max(1, currentStep - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {currentStep < 6 ? (
              <Button
                type="button"
                disabled={currentStep === 1 && !activeProject}
                onClick={() => {
                  if (currentStep === 3) {
                    setCompletedSteps((prev) => Array.from(new Set([...prev, 3])));
                    void saveProgress({ markStepComplete: 3, currentStep: 4 });
                  }
                  goToStep(Math.min(6, currentStep + 1));
                }}
              >
                Next: {ONBOARDING_STEPS[currentStep]?.shortTitle}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Link
                href="/dashboard"
                className={buttonClassName({ variant: "outline", size: "md" })}
              >
                Return to Overview
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl py-12 text-sm text-slate-500">
          Loading onboarding wizard...
        </div>
      }
    >
      <OnboardingWizardInner />
    </Suspense>
  );
}
