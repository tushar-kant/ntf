"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Users, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SubscriberItem {
  id: string;
  status: "active" | "expired" | "unsubscribed";
  origin: string;
  browser: string;
  timezone?: string;
  lastActiveIp?: string;
  tags?: string[];
  subscribedAt: string;
  lastSeenAt?: string;
}

interface SubscribersResponse {
  summary: { active: number; expired: number; unsubscribed: number };
  subscribers: SubscriberItem[];
}

export default function ProjectSubscribersPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [data, setData] = useState<SubscribersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const qs = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    fetch(`/api/projects/${projectId}/subscribers${qs}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: SubscribersResponse;
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load subscribers.");
          return;
        }
        setError(null);
        setData(parsed.data);
      })
      .catch(() => {
        if (active) setError("Network error while loading subscribers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, statusFilter]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Subscribers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Privacy-conscious subscriber list. Push endpoints and auth keys are never
          exposed in the dashboard.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-1">
              <CardDescription>Active</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-700">
                {data.summary.active.toLocaleString("en-IN")}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription>Expired (404/410)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-700">
                {data.summary.expired.toLocaleString("en-IN")}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription>Unsubscribed</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-700">
                {data.summary.unsubscribed.toLocaleString("en-IN")}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Subscriber Directory</CardTitle>
            <CardDescription>Showing latest 100 matching records</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {["all", "active", "expired", "unsubscribed"].map((filter) => (
              <Button
                key={filter}
                size="sm"
                variant={statusFilter === filter ? "primary" : "outline"}
                onClick={() => {
                  setLoading(true);
                  setStatusFilter(filter);
                }}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading subscribers...</p>
          ) : !data || data.subscribers.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-10 text-center">
              <Users className="h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-900">
                No subscribers found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Visitors who opt in via your SDK will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Browser &amp; Timezone</th>
                    <th className="py-2 pr-4">Origin</th>
                    <th className="py-2 pr-4">Last Active IP</th>
                    <th className="py-2 pr-4">Tags</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Subscribed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.subscribers.map((sub) => (
                    <tr key={sub.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">
                        <div>{sub.browser}</div>
                        {sub.timezone ? (
                          <div className="text-[11px] font-normal text-slate-400">
                            {sub.timezone}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                        {sub.origin}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                        {sub.lastActiveIp || (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4">
                        {sub.tags && sub.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {sub.tags.map((t) => (
                              <Badge key={t} variant="default">
                                {t}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge
                          variant={
                            sub.status === "active"
                              ? "success"
                              : sub.status === "expired"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {sub.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right text-xs text-slate-500">
                        {new Date(sub.subscribedAt).toLocaleDateString()}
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
  );
}
