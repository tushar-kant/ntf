"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Copy, Plus, Send, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface CampaignItem {
  id: string;
  name: string;
  title: string;
  status: string;
  creditsReserved: number;
  creditsCharged: number;
  stats: {
    totalTargeted: number;
    attempted: number;
    accepted: number;
    failed: number;
    expired: number;
    clicked: number;
  };
  createdAt: string;
}

function statusVariant(status: string): "success" | "warning" | "error" | "default" | "neutral" {
  if (status === "completed") return "success";
  if (status === "queued" || status === "sending") return "default";
  if (status === "failed") return "error";
  if (status === "cancelled") return "warning";
  return "neutral";
}

export default function ProjectCampaignsPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/projects/${projectId}/campaigns`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: { campaigns: CampaignItem[] };
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load campaigns.");
          return;
        }
        setCampaigns(parsed.data.campaigns);
      })
      .catch(() => {
        if (active) setError("Network error while loading campaigns.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Campaigns</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, send, and review Web Push campaigns for this website.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/dashboard/websites/${projectId}/automations`}
            className={buttonClassName({ variant: "outline", size: "md" })}
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            Automations
          </Link>
          <Link
            href={`/dashboard/websites/${projectId}/campaigns/new`}
            className={buttonClassName({ variant: "primary", size: "md" })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Campaign
          </Link>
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

      <Card>
        <CardHeader>
          <CardTitle>Campaign History</CardTitle>
          <CardDescription>
            {loading ? "Loading..." : `${campaigns.length} campaign(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading campaigns...</p>
          ) : campaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-10 text-center">
              <Send className="h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-900">No campaigns yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Compose your first push notification to reach active subscribers.
              </p>
              <Link
                href={`/dashboard/websites/${projectId}/campaigns/new`}
                className={buttonClassName({
                  variant: "primary",
                  size: "sm",
                  className: "mt-4",
                })}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Create First Campaign
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <Link
                    href={`/dashboard/websites/${projectId}/campaigns/${c.id}`}
                    className="min-w-0 flex-1 transition-colors hover:text-indigo-700"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{c.name}</span>
                      <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">{c.title}</p>
                  </Link>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span>Targeted: {c.stats.totalTargeted}</span>
                    <span>Accepted: {c.stats.accepted}</span>
                    <span>Failed: {c.stats.failed}</span>
                    <span>Clicks: {c.stats.clicked}</span>
                    <Link
                      href={`/dashboard/websites/${projectId}/campaigns/new?from=${c.id}`}
                      className={buttonClassName({ variant: "outline", size: "sm" })}
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
