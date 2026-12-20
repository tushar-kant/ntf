import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CheckCircle2, Clock, Compass, Globe, Plus } from "lucide-react";
import { OverviewAnalytics } from "@/components/dashboard/overview-analytics";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ONBOARDING_STEPS } from "@/lib/onboarding";
import { getDashboardInsights } from "@/services/analytics.service";
import { getCurrentSession } from "@/services/auth.service";
import { getOnboardingSummaryForUser } from "@/services/onboarding.service";

async function DashboardOverviewContent() {
  await connection();
  const session = await getCurrentSession();
  if (!session) {
    return null;
  }

  const [insightsResult, summaryResult] = await Promise.allSettled([
    getDashboardInsights(session.userId),
    getOnboardingSummaryForUser(session.userId),
  ]);

  const insights =
    insightsResult.status === "fulfilled" ? insightsResult.value : null;
  const summary =
    summaryResult.status === "fulfilled" ? summaryResult.value : null;

  const completed = new Set(summary?.completedSteps ?? []);
  const completedCount = completed.size;
  const totalCount = ONBOARDING_STEPS.length;
  const pct = Math.round((completedCount / totalCount) * 100);
  const onboardingHref = summary?.primaryProjectId
    ? `/dashboard/onboarding?projectId=${summary.primaryProjectId}`
    : "/dashboard/onboarding";
  const newCampaignHref = summary?.primaryProjectId
    ? `/dashboard/websites/${summary.primaryProjectId}/campaigns/new`
    : "/dashboard/onboarding";

  const nextStepNumber =
    ONBOARDING_STEPS.find((s) => !completed.has(s.step))?.step ?? 6;

  const checklistCard = (
    <Card className="overflow-hidden border-slate-200">
      <div className="h-1 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500" />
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

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
          <Clock className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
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
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all"
            style={{ width: `${Math.max(pct, 5)}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {ONBOARDING_STEPS.map((step) => {
            const done = completed.has(step.step);
            const isNext = !summary?.isComplete && step.step === nextStepNumber;
            const stepHref = summary?.primaryProjectId
              ? `/dashboard/onboarding?projectId=${summary.primaryProjectId}&step=${step.step}`
              : `/dashboard/onboarding?step=${step.step}`;

            return (
              <Link
                key={step.step}
                href={stepHref}
                className={`group flex items-center justify-between gap-2.5 rounded-xl border p-3 text-sm transition-all hover:-translate-y-0.5 hover:shadow-xs ${
                  isNext
                    ? "border-indigo-300 bg-indigo-50/60 text-indigo-950 ring-1 ring-indigo-200"
                    : done
                      ? "border-emerald-200/80 bg-emerald-50/40 text-emerald-950"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {done ? (
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        isNext
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-300 bg-slate-50 text-slate-600"
                      }`}
                    >
                      {step.step}
                    </span>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold leading-tight">{step.title}</p>
                      {isNext ? (
                        <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                          Next
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {done ? "Completed" : `~${step.estimatedMinutes} min`}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className={`h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                    isNext ? "text-indigo-600" : "text-slate-300 group-hover:text-slate-500"
                  }`}
                />
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={
              summary?.primaryProjectId
                ? `/dashboard/onboarding?projectId=${summary.primaryProjectId}&step=${nextStepNumber}`
                : onboardingHref
            }
            className={buttonClassName({ variant: "primary", size: "md" })}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            {summary?.hasProject
              ? summary.isComplete
                ? "Review Guided Setup"
                : `Continue: Step ${nextStepNumber}`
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

  return (
    <div className="space-y-6">
      {/* Header + 1-Click Quick Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your subscribers, push delivery health, and recommended next actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={onboardingHref}
            className={buttonClassName({ variant: "outline", size: "sm" })}
          >
            <Compass className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            Guided Setup
          </Link>
          <Link
            href="/dashboard/websites"
            className={buttonClassName({ variant: "outline", size: "sm" })}
          >
            <Globe className="h-4 w-4 text-slate-600" aria-hidden="true" />
            Websites
          </Link>
          <Link
            href={newCampaignHref}
            className={buttonClassName({ variant: "primary", size: "sm" })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {summary?.hasProject ? "New Campaign" : "Connect Site"}
          </Link>
        </div>
      </div>

      {/* Adaptive Flow: First-time users see Setup Checklist first; active users see Analytics first */}
      {!summary?.isComplete ? (
        <>
          {checklistCard}
          {insights ? <OverviewAnalytics insights={insights} /> : null}
        </>
      ) : (
        <>
          {insights ? (
            <OverviewAnalytics insights={insights} />
          ) : (
            <Card>
              <CardContent className="py-6 text-sm text-red-700">
                Could not load live dashboard analytics right now.
              </CardContent>
            </Card>
          )}
          {checklistCard}
        </>
      )}
    </div>
  );
}

export default function DashboardOverviewPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-10 w-48 animate-pulse rounded-lg bg-slate-200" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((idx) => (
                <Card key={idx}>
                  <CardContent className="py-8 text-sm text-slate-400">
                    Loading...
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        }
      >
        <DashboardOverviewContent />
      </Suspense>
    </div>
  );
}
