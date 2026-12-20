import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { AlertCircle, CheckCircle2, Clock, Database, Sparkles } from "lucide-react";
import { OverviewAnalytics } from "@/components/dashboard/overview-analytics";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDatabaseStatus } from "@/lib/db";
import { ONBOARDING_STEPS } from "@/lib/onboarding";
import { getDashboardInsights } from "@/services/analytics.service";
import { getCurrentSession } from "@/services/auth.service";
import { getOnboardingSummaryForUser } from "@/services/onboarding.service";

async function DatabaseStatusBadge() {
  await connection();
  const dbStatus = await getDatabaseStatus();

  if (dbStatus.connected) {
    return (
      <Badge variant="success">
        <Database className="h-3.5 w-3.5" aria-hidden="true" />
        MongoDB Connected
      </Badge>
    );
  }

  if (dbStatus.configured) {
    return (
      <Badge variant="error">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        MongoDB Connection Failed
      </Badge>
    );
  }

  return (
    <Badge variant="warning">
      <Database className="h-3.5 w-3.5" aria-hidden="true" />
      MONGODB_URI Not Set
    </Badge>
  );
}

async function OverviewMetrics() {
  await connection();
  const session = await getCurrentSession();
  if (!session) {
    return null;
  }

  try {
    const insights = await getDashboardInsights(session.userId);
    return <OverviewAnalytics insights={insights} />;
  } catch {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-red-700">
          Could not load live dashboard analytics right now.
        </CardContent>
      </Card>
    );
  }
}

async function OnboardingChecklistCard() {
  await connection();
  const session = await getCurrentSession();
  if (!session) {
    return null;
  }

  let summary = null;
  try {
    summary = await getOnboardingSummaryForUser(session.userId);
  } catch {
    summary = null;
  }

  const completed = new Set(summary?.completedSteps ?? []);
  const completedCount = completed.size;
  const totalCount = ONBOARDING_STEPS.length;
  const pct = Math.round((completedCount / totalCount) * 100);
  const onboardingHref = summary?.primaryProjectId
    ? `/dashboard/onboarding?projectId=${summary.primaryProjectId}`
    : "/dashboard/onboarding";

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle>
              {summary?.isComplete
                ? "Website Setup Complete"
                : "Welcome to NotifyBuff — Setup Checklist"}
            </CardTitle>
            <Badge variant={summary?.isComplete ? "success" : "default"}>
              {completedCount}/{totalCount} steps
            </Badge>
          </div>
          <CardDescription className="mt-1">
            {summary?.primaryProjectName
              ? `Active website: ${summary.primaryProjectName} (${summary.primaryProjectDomain})`
              : "Connect your first website and send a free test push notification in a few minutes."}
          </CardDescription>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {summary && summary.estimatedMinutesRemaining > 0
              ? `~${summary.estimatedMinutesRemaining} min left`
              : "All set!"}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{ width: `${Math.max(pct, 5)}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ONBOARDING_STEPS.map((step) => {
            const done = completed.has(step.step);
            return (
              <div
                key={step.step}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${
                  done
                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-950"
                    : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-[10px] font-bold text-slate-600">
                    {step.step}
                  </span>
                )}
                <div>
                  <p className="font-medium leading-tight">{step.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    ~{step.estimatedMinutes} min
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href={onboardingHref}
            className={buttonClassName({ variant: "primary", size: "md" })}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {summary?.hasProject
              ? summary.isComplete
                ? "Review Guided Setup"
                : "Continue Onboarding"
              : "Start Guided Setup"}
          </Link>
          <Link
            href="/dashboard/websites"
            className={buttonClassName({ variant: "outline", size: "md" })}
          >
            Manage Websites
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardOverviewPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time account summary. Metrics reflect actual database records only.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Suspense
            fallback={
              <Badge variant="neutral">
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                Checking database...
              </Badge>
            }
          >
            <DatabaseStatusBadge />
          </Suspense>
        </div>
      </div>

      {/* Zero-fake-data metric cards */}
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <Card key={idx}>
                <CardContent className="py-6 text-sm text-slate-400">
                  Loading...
                </CardContent>
              </Card>
            ))}
          </div>
        }
      >
        <OverviewMetrics />
      </Suspense>

      {/* Persistent Guided Onboarding Checklist */}
      <Suspense
        fallback={
          <Card>
            <CardContent className="py-6 text-sm text-slate-400">
              Loading onboarding checklist...
            </CardContent>
          </Card>
        }
      >
        <OnboardingChecklistCard />
      </Suspense>
    </div>
  );
}
