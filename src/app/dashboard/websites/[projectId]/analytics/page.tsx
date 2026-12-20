"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ConversionFunnels,
  type OptInFunnelProps,
} from "@/components/analytics/conversion-funnels";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AnalyticsData {
  windowDays: number;
  subscribers: { active: number; expired: number; unsubscribed: number };
  campaigns: {
    sentCount: number;
    attempted: number;
    accepted: number;
    failed: number;
    expired: number;
    shown?: number;
    clicked: number;
    dismissed?: number;
    acceptedCtrPercent: number;
  };
  optInFunnel?: OptInFunnelProps;
  subscriberGrowth: Array<{ date: string; newSubscribers: number }>;
}

export default function ProjectAnalyticsPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/projects/${projectId}/analytics?days=${days}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: AnalyticsData;
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load analytics.");
          return;
        }
        setError(null);
        setData(parsed.data);
      })
      .catch(() => {
        if (active) setError("Network error while loading analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, days]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analytics</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real database metrics. CTR is calculated as{" "}
            <code className="font-mono text-xs">clicks / accepted</code> (accepted-to-click
            rate).
          </p>
        </div>

        <div className="flex gap-2">
          {([7, 30, 90] as const).map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "primary" : "outline"}
              onClick={() => {
                setLoading(true);
                setDays(d);
              }}
            >
              {d}d
            </Button>
          ))}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {loading || !data ? (
        <Card>
          <CardContent className="py-10 text-sm text-slate-500">
            Loading analytics...
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {[
              { label: "Active Subscribers", value: data.subscribers.active },
              { label: "Campaigns Sent", value: data.campaigns.sentCount },
              { label: "Attempted", value: data.campaigns.attempted },
              { label: "Accepted", value: data.campaigns.accepted },
              { label: "Shown", value: data.campaigns.shown ?? 0 },
              { label: "Tracked Clicks", value: data.campaigns.clicked },
              { label: "Cleared", value: data.campaigns.dismissed ?? 0 },
              {
                label: "Accepted-to-Click",
                value: `${data.campaigns.acceptedCtrPercent}%`,
              },
            ].map((item) => (
              <Card key={item.label}>
                <CardHeader className="pb-1">
                  <CardDescription className="text-xs">{item.label}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-xl font-bold text-slate-900">
                    {typeof item.value === "number"
                      ? item.value.toLocaleString("en-IN")
                      : item.value}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <ConversionFunnels
            optInFunnel={
              data.optInFunnel ?? {
                impressions: 0,
                accepted: 0,
                rejected: 0,
                dismissed: 0,
                acceptRatePercent: 0,
              }
            }
            pushFunnel={{
              targeted: data.campaigns.attempted,
              accepted: data.campaigns.accepted,
              shown: data.campaigns.shown ?? 0,
              clicked: data.campaigns.clicked,
              dismissed: data.campaigns.dismissed ?? 0,
            }}
          />

          <Card>
            <CardHeader>
              <CardTitle>New Subscribers ({days} Days)</CardTitle>
              <CardDescription>Daily opt-in subscriptions recorded by NotifyBuff</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.subscriberGrowth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickFormatter={(val: string) => val.slice(5)}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#64748b" }}
                    />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="newSubscribers"
                      name="New Subscribers"
                      stroke="#4f46e5"
                      fill="#e0e7ff"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
