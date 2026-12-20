"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Globe,
  Info,
  Laptop,
  MousePointerClick,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardInsights } from "@/services/analytics.service";

export function OverviewAnalytics({ insights }: { insights: DashboardInsights }) {
  const {
    kpis,
    performanceTrend,
    recommendations,
    creditForecast,
    topCampaigns,
    growthSources,
    browserBreakdown,
    deviceBreakdown,
    failureExplanations,
  } = insights;

  return (
    <div className="space-y-5">
      {/* 4 Action-Oriented KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="transition-all hover:border-indigo-200 hover:shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4">
            <CardDescription className="text-xs font-medium text-slate-600">
              Active subscribers
            </CardDescription>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="text-2xl font-bold tracking-tight text-slate-900">
              {kpis.activeSubscribers.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-[11px] font-medium text-emerald-700">
              +{kpis.subscriberGrowthPercent}% ({kpis.newSubscribers30d.toLocaleString("en-IN")} in 30d)
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:border-emerald-200 hover:shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4">
            <CardDescription className="text-xs font-medium text-slate-600">
              Notifications accepted
            </CardDescription>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <BellRing className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="text-2xl font-bold tracking-tight text-slate-900">
              {kpis.acceptedLast30d.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Last 30 days • Push service accepted
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:border-violet-200 hover:shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4">
            <CardDescription className="text-xs font-medium text-slate-600">
              Click-through rate
            </CardDescription>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <MousePointerClick className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="text-2xl font-bold tracking-tight text-slate-900">
              {kpis.ctrPercentLast30d}%
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Accepted-to-click ({kpis.clicksLast30d.toLocaleString("en-IN")} clicks)
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:border-amber-200 hover:shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4">
            <CardDescription className="text-xs font-medium text-slate-600">
              Available credits
            </CardDescription>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="text-2xl font-bold tracking-tight text-slate-900">
              {kpis.totalCredits.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {kpis.freeCredits.toLocaleString("en-IN")} free +{" "}
              {kpis.paidCredits.toLocaleString("en-IN")} paid
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Chart + Recommended Next Actions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Performance (Last 7 Days)
                </CardTitle>
                <CardDescription className="text-xs">
                  Push service accepted deliveries vs. tracked notification clicks (kept separate).
                </CardDescription>
              </div>
              <Badge variant="neutral">Last 7 days</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={performanceTrend}
                  margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="accepted"
                    name="Accepted by Push Service"
                    stroke="#4f46e5"
                    fill="#e0e7ff"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="clicked"
                    name="Tracked Clicks"
                    stroke="#059669"
                    fill="#d1fae5"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-indigo-600" aria-hidden="true" />
              Recommended next actions
            </CardTitle>
            <CardDescription>
              Actionable insights from your campaigns, subscribers, and credit balance.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className={`rounded-lg border p-3 ${
                  rec.severity === "warning"
                    ? "border-amber-200 bg-amber-50/70"
                    : rec.severity === "success"
                      ? "border-emerald-200 bg-emerald-50/60"
                      : "border-indigo-200 bg-indigo-50/60"
                }`}
              >
                <div className="flex items-start gap-2">
                  {rec.severity === "warning" ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  ) : rec.severity === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {rec.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {rec.description}
                    </p>
                    <Link
                      href={rec.ctaHref}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                    >
                      {rec.ctaLabel}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Credit Usage Forecast + Best-Performing Campaigns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              Credit Usage Forecast
            </CardTitle>
            <CardDescription>
              Runway based on active subscribers and 30-day usage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-600">Full sends remaining</span>
              <span className="font-bold text-slate-900">
                {creditForecast.estimatedFullSendsRemaining !== null
                  ? `~${creditForecast.estimatedFullSendsRemaining.toLocaleString("en-IN")} campaigns`
                  : "No active subscribers"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-600">30-day credits charged</span>
              <span className="font-semibold text-slate-900">
                {creditForecast.creditsUsedLast30Days.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-600">Avg daily burn</span>
              <span className="font-semibold text-slate-900">
                {creditForecast.avgDailyBurn} / day
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-600">Estimated runway</span>
              <span className="font-semibold text-slate-900">
                {creditForecast.estimatedDaysRemaining !== null
                  ? `~${creditForecast.estimatedDaysRemaining} days`
                  : "No recent burn"}
              </span>
            </div>
            <Link
              href="/dashboard/billing"
              className={buttonClassName({
                variant: "outline",
                size: "sm",
                className: "w-full justify-center",
              })}
            >
              Manage Credits &amp; Top-ups
            </Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Best-Performing Campaigns</CardTitle>
            <CardDescription>
              Ranked by accepted-to-click CTR. Accepted deliveries do not imply user impressions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {topCampaigns.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No sent campaigns yet. Launch your first campaign to compare performance.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="pb-2 font-medium">Campaign</th>
                      <th className="pb-2 text-right font-medium">Accepted</th>
                      <th className="pb-2 text-right font-medium">Reach</th>
                      <th className="pb-2 text-right font-medium">Clicks</th>
                      <th className="pb-2 text-right font-medium">CTR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topCampaigns.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/dashboard/websites/${c.projectId}/campaigns/${c.id}`}
                            className="font-medium text-indigo-700 hover:underline"
                          >
                            {c.name}
                          </Link>
                        </td>
                        <td className="py-2.5 text-right text-slate-700">
                          {c.accepted.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 text-right text-slate-600">
                          {c.reachPercent}%
                        </td>
                        <td className="py-2.5 text-right text-slate-700">
                          {c.clicked.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-emerald-700">
                          {c.ctrPercent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Subscriber Growth Sources, Browser/Device Breakdown, Failed Delivery Explanations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-600" />
              Subscriber Growth Sources
            </CardTitle>
            <CardDescription>Active subscribers by origin domain.</CardDescription>
          </CardHeader>
          <CardContent>
            {growthSources.length === 0 ? (
              <p className="text-sm text-slate-500">No active subscribers yet.</p>
            ) : (
              <div className="space-y-2.5">
                {growthSources.map((src) => (
                  <div key={src.origin} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-700">
                        {src.origin}
                      </span>
                      <span className="text-slate-600">
                        {src.count.toLocaleString("en-IN")} ({src.sharePercent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.max(src.sharePercent, 3)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Laptop className="h-4 w-4 text-indigo-600" />
              Browser &amp; Device Breakdown
            </CardTitle>
            <CardDescription>Active subscriber client distribution.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {browserBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500">No subscriber client data yet.</p>
            ) : (
              <>
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Browsers
                  </p>
                  <div className="space-y-1.5">
                    {browserBreakdown.map((b) => (
                      <div
                        key={b.name}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-slate-700">{b.name}</span>
                        <span className="text-slate-600">
                          {b.count} ({b.sharePercent}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Devices
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {deviceBreakdown.map((d) => (
                      <Badge key={d.name} variant="neutral">
                        {d.name}: {d.sharePercent}%
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Failed Delivery Explanations
            </CardTitle>
            <CardDescription>Last 30 days non-accepted deliveries.</CardDescription>
          </CardHeader>
          <CardContent>
            {failureExplanations.length === 0 ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                No delivery failures or expiries recorded in the last 30 days.
              </div>
            ) : (
              <div className="space-y-3">
                {failureExplanations.map((item) => (
                  <div
                    key={item.code}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {item.title}
                      </span>
                      <Badge variant="warning">{item.count}</Badge>
                    </div>
                    <p className="mt-1 text-slate-600">{item.explanation}</p>
                    <p className="mt-1 font-medium text-indigo-700">
                      {item.action}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
