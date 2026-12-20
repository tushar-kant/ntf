"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Coins,
  Globe,
  Laptop,
  MousePointerClick,
  RefreshCw,
  Send,
  ShieldAlert,
  Users,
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
import { ConversionFunnels } from "@/components/analytics/conversion-funnels";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ScopedAnalyticsResult } from "@/services/analytics.service";

function AnalyticsHubInner() {
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get("projectId") || "";
  const initialCampaignId = searchParams.get("campaignId") || "";

  const [projectId, setProjectId] = useState(initialProjectId);
  const [campaignId, setCampaignId] = useState(initialCampaignId);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [chartMode, setChartMode] = useState<"deliveries" | "subscribers">("deliveries");
  const [data, setData] = useState<ScopedAnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const params = new URLSearchParams();
        params.set("days", String(days));
        if (projectId) params.set("projectId", projectId);
        if (campaignId) params.set("campaignId", campaignId);

        const res = await fetch(`/api/analytics?${params.toString()}`);
        const json = (await res.json()) as {
          success: boolean;
          data?: ScopedAnalyticsResult;
          error?: { message?: string };
        };
        if (!res.ok || !json.success || !json.data) {
          setError(json.error?.message || "Failed to load analytics.");
          return;
        }
        setError(null);
        setData(json.data);
      } catch {
        setError("Network error while loading analytics.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [projectId, campaignId, days]
  );

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const filteredCampaignOptions =
    data?.campaigns.filter((c) => !projectId || c.projectId === projectId) ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Analytics Hub
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Check subscriber growth, campaign deliveries, CTR, browsers, and failure diagnostics in one place.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  days === d
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={refreshing}
            onClick={() => void loadAnalytics({ silent: true })}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Website + Campaign Filter Bar */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="space-y-1 lg:col-span-5">
            <label htmlFor="analytics-website" className="block text-xs font-medium text-slate-700">
              Filter by Website
            </label>
            <select
              id="analytics-website"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setCampaignId("");
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Websites</option>
              {data?.websites.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.domain})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 lg:col-span-5">
            <label htmlFor="analytics-campaign" className="block text-xs font-medium text-slate-700">
              Filter by Campaign
            </label>
            <select
              id="analytics-campaign"
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Campaigns</option>
              {filteredCampaignOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-2">
            {campaignId || projectId ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setProjectId("");
                  setCampaignId("");
                }}
              >
                Reset Filters
              </Button>
            ) : (
              <Link
                href={
                  data?.websites[0]?.id
                    ? `/dashboard/websites/${data.websites[0].id}/campaigns/new`
                    : "/dashboard/websites"
                }
                className={buttonClassName({
                  variant: "primary",
                  size: "sm",
                  className: "w-full justify-center",
                })}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                New Campaign
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {loading || !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-3 w-20 rounded bg-slate-200" />
                  <div className="mt-3 h-7 w-14 rounded bg-slate-200" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="h-72 animate-pulse bg-slate-50" />
        </div>
      ) : (
        <>
          {/* 6-Card KPI Strip */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: "Active Subscribers",
                value: data.kpis.activeSubscribers.toLocaleString("en-IN"),
                sub: `+${data.kpis.newSubscribers.toLocaleString("en-IN")} in ${days}d`,
                icon: Users,
                color: "bg-indigo-50 text-indigo-600",
              },
              {
                label: "Targeted",
                value: data.kpis.attempted.toLocaleString("en-IN"),
                sub: `${data.kpis.campaignsCount} campaign${data.kpis.campaignsCount === 1 ? "" : "s"}`,
                icon: Send,
                color: "bg-slate-100 text-slate-600",
              },
              {
                label: "Accepted",
                value: data.kpis.accepted.toLocaleString("en-IN"),
                sub: `${data.kpis.deliveryRatePercent}% delivery • ${(data.kpis.shown ?? 0).toLocaleString("en-IN")} shown`,
                icon: BellRing,
                color: "bg-emerald-50 text-emerald-600",
              },
              {
                label: "Clicks",
                value: data.kpis.clicked.toLocaleString("en-IN"),
                sub: `${data.kpis.uniqueClickers.toLocaleString("en-IN")} unique • ${(data.kpis.dismissed ?? 0).toLocaleString("en-IN")} cleared`,
                icon: MousePointerClick,
                color: "bg-violet-50 text-violet-600",
              },
              {
                label: "Accepted CTR",
                value: `${data.kpis.ctrPercent}%`,
                sub: "Clicks / Accepted",
                icon: CheckCircle2,
                color: "bg-amber-50 text-amber-600",
              },
              {
                label: "Failed / Expired",
                value: (data.kpis.failed + data.kpis.expiredDeliveries).toLocaleString("en-IN"),
                sub:
                  data.kpis.creditsPerClick > 0
                    ? `${data.kpis.creditsPerClick} cr/click • ${data.kpis.creditsCharged} cr`
                    : `${data.kpis.creditsCharged.toLocaleString("en-IN")} credits used`,
                icon: Coins,
                color: "bg-rose-50 text-rose-600",
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.label} className="transition-all hover:border-indigo-200">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-medium text-slate-500">
                        {kpi.label}
                      </span>
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${kpi.color}`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                      {kpi.value}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">{kpi.sub}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Conversion Funnels: Opt-In Bell + Push Delivery */}
          <ConversionFunnels
            optInFunnel={data.optInFunnel}
            pushFunnel={{
              targeted: data.kpis.attempted,
              accepted: data.kpis.accepted,
              shown: data.kpis.shown ?? 0,
              clicked: data.kpis.clicked,
              dismissed: data.kpis.dismissed ?? 0,
            }}
          />

          {/* Trend Chart */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">
                    {chartMode === "deliveries"
                      ? `Push Deliveries & Clicks (Last ${days} Days)`
                      : `New Subscribers (Last ${days} Days)`}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {chartMode === "deliveries"
                      ? "Accepted deliveries and notification clicks are tracked separately."
                      : "Daily new opt-in subscribers for the selected scope."}
                  </CardDescription>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setChartMode("deliveries")}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      chartMode === "deliveries"
                        ? "bg-white text-indigo-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Deliveries &amp; Clicks
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode("subscribers")}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      chartMode === "subscribers"
                        ? "bg-white text-indigo-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Subscriber Growth
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.trend}
                    margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                    {chartMode === "deliveries" ? (
                      <>
                        <Area
                          type="monotone"
                          dataKey="accepted"
                          name="Accepted"
                          stroke="#4f46e5"
                          fill="#4f46e5"
                          fillOpacity={0.14}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="clicked"
                          name="Clicks"
                          stroke="#10b981"
                          fill="#10b981"
                          fillOpacity={0.14}
                          strokeWidth={2}
                        />
                      </>
                    ) : (
                      <Area
                        type="monotone"
                        dataKey="newSubscribers"
                        name="New Subscribers"
                        stroke="#4f46e5"
                        fill="#4f46e5"
                        fillOpacity={0.16}
                        strokeWidth={2}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Compact List Health & ROI Strip */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs sm:grid-cols-4">
            <div>
              <span className="text-slate-500">Delivery Success Rate</span>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                {data.kpis.deliveryRatePercent}%
              </p>
            </div>
            <div>
              <span className="text-slate-500">Unique Subscribers Clicked</span>
              <p className="mt-0.5 font-mono text-sm font-bold text-indigo-700">
                {data.kpis.uniqueClickers.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Credits per Click</span>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                {data.kpis.creditsPerClick > 0 ? `${data.kpis.creditsPerClick} cr` : "—"}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Expired / Unsubscribed</span>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                {data.kpis.expiredSubscribers.toLocaleString("en-IN")} /{" "}
                {data.kpis.unsubscribedCount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* Campaign-by-Campaign Performance Table */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Campaign Performance Breakdown</CardTitle>
                  <CardDescription className="text-xs">
                    Click a campaign to filter analytics to it, or open its full delivery log.
                  </CardDescription>
                </div>
                {campaignId ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCampaignId("")}
                  >
                    Show All Campaigns
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              {data.campaignBreakdown.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
                  <Send className="h-8 w-8 text-slate-300" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    No campaigns in this {days}-day window
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Try expanding the time window or send your first push campaign.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="py-2.5 pr-4">Campaign</th>
                        <th className="py-2.5 pr-4">Website</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 pr-4 text-right">Accepted</th>
                        <th className="py-2.5 pr-4 text-right">Shown</th>
                        <th className="py-2.5 pr-4 text-right">Clicks</th>
                        <th className="py-2.5 pr-4 text-right">Cleared</th>
                        <th className="py-2.5 pr-4 text-right">CTR</th>
                        <th className="py-2.5 pr-4 text-right">Credits</th>
                        <th className="py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.campaignBreakdown.map((c) => {
                        const isSelected = campaignId === c.id;
                        return (
                          <tr
                            key={c.id}
                            className={`transition-colors ${
                              isSelected ? "bg-indigo-50/50" : "hover:bg-slate-50/70"
                            }`}
                          >
                            <td className="py-3 pr-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setProjectId(c.projectId);
                                  setCampaignId(isSelected ? "" : c.id);
                                }}
                                className="text-left font-semibold text-slate-900 hover:text-indigo-700"
                              >
                                {c.name}
                              </button>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-600">{c.websiteName}</td>
                            <td className="py-3 pr-4">
                              <Badge
                                variant={
                                  c.status === "completed"
                                    ? "success"
                                    : c.status === "failed"
                                      ? "error"
                                      : "neutral"
                                }
                              >
                                {c.status}
                              </Badge>
                            </td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-slate-900">
                              {c.accepted.toLocaleString("en-IN")} / {c.totalTargeted.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-slate-700">
                              {(c.shown ?? 0).toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-slate-900">
                              {c.clicked.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-slate-600">
                              {(c.dismissed ?? 0).toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono text-xs font-semibold text-indigo-700">
                              {c.ctrPercent}%
                            </td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-slate-600">
                              {c.creditsCharged.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 text-right">
                              <Link
                                href={`/dashboard/websites/${c.projectId}/campaigns/${c.id}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                              >
                                Details
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Clicks ("Who Clicked") */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MousePointerClick className="h-4 w-4 text-violet-600" aria-hidden="true" />
                Recent Click Activity (Who Clicked)
              </CardTitle>
              <CardDescription className="text-xs">
                Latest notification clicks matched to subscriber browser, device, origin, and tags via the service worker.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.recentClicks.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No clicks recorded in this window yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="py-2 pr-4">Subscriber</th>
                        <th className="py-2 pr-4">Origin</th>
                        <th className="py-2 pr-4">Tags</th>
                        <th className="py-2 pr-4">Campaign</th>
                        <th className="py-2 text-right">Clicked At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.recentClicks.map((clk) => (
                        <tr key={clk.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-4">
                            <div className="font-medium text-slate-900">
                              {clk.browser} &middot; {clk.device}
                            </div>
                            {clk.subscriberId ? (
                              <span className="font-mono text-[10px] text-slate-400">
                                sub_{clk.subscriberId.slice(-6)}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2.5 pr-4 text-xs text-slate-600">
                            {clk.origin}
                          </td>
                          <td className="py-2.5 pr-4">
                            {clk.tags.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {clk.tags.slice(0, 3).map((tag) => (
                                  <Badge key={tag} variant="neutral">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-xs font-medium text-indigo-700">
                            {clk.campaignName}
                          </td>
                          <td className="py-2.5 text-right text-xs text-slate-500">
                            {new Date(clk.clickedAt).toLocaleString("en-IN", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bottom Grid: Browsers/Devices + Growth Sources + Failure Explanations */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Browsers & Devices */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Laptop className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Browsers &amp; Devices
                </CardTitle>
                <CardDescription className="text-xs">
                  Active subscriber environment breakdown.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {data.browserBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-500">No active subscribers yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.browserBreakdown.map((b) => (
                      <div key={b.name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-800">{b.name}</span>
                          <span className="font-mono text-slate-500">
                            {b.count} ({b.sharePercent}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${Math.max(b.sharePercent, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {data.deviceBreakdown.length > 0 ? (
                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {data.deviceBreakdown.map((d) => (
                      <Badge key={d.name} variant="neutral">
                        {d.name}: {d.sharePercent}%
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {/* Growth Sources */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Globe className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Subscriber Origins
                </CardTitle>
                <CardDescription className="text-xs">
                  Where your active push subscribers opted in.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.growthSources.length === 0 ? (
                  <p className="text-xs text-slate-500">No subscriber origin data yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.growthSources.map((src) => (
                      <div key={src.origin} className="space-y-1">
                        <div className="flex justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-slate-800">{src.origin}</span>
                          <span className="shrink-0 font-mono text-slate-500">
                            {src.count} ({src.sharePercent}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${Math.max(src.sharePercent, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Failure Explanations */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  Delivery Diagnostics
                </CardTitle>
                <CardDescription className="text-xs">
                  Plain-English breakdown of failed/expired pushes (0 credits charged).
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.failureExplanations.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50/70 p-3 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    No delivery failures recorded in this window.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {data.failureExplanations.map((f) => (
                      <div
                        key={f.code}
                        className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 font-semibold text-amber-950">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                            {f.title}
                          </span>
                          <Badge variant="warning">{f.count}</Badge>
                        </div>
                        <p className="mt-1 text-slate-600">{f.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export default function AnalyticsHubPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl py-10 text-sm text-slate-500">
          Loading analytics hub...
        </div>
      }
    >
      <AnalyticsHubInner />
    </Suspense>
  );
}
