"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RefreshCw, Send, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface CampaignDetail {
  id: string;
  name: string;
  title: string;
  body: string;
  destinationUrl: string;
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
  completedAt?: string;
}

export default function CampaignDetailPage() {
  const params = useParams<{ projectId: string; campaignId: string }>();
  const { projectId, campaignId } = params;

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCampaign = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/campaigns/${campaignId}`);
      const json = (await res.json()) as {
        success: boolean;
        data?: { campaign: CampaignDetail };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Failed to load campaign.");
        return;
      }
      setError(null);
      setCampaign(json.data.campaign);
    } catch {
      setError("Network error while loading campaign.");
    } finally {
      setLoading(false);
    }
  }, [projectId, campaignId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/projects/${projectId}/campaigns/${campaignId}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: { campaign: CampaignDetail };
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load campaign.");
          return;
        }
        setCampaign(parsed.data.campaign);
      })
      .catch(() => {
        if (active) setError("Network error while loading campaign.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, campaignId]);

  async function handleAction(action: "send" | "cancel") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/campaigns/${campaignId}/${action}`,
        { method: "POST" }
      );
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message || `Failed to ${action} campaign.`);
        return;
      }
      await loadCampaign();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl py-10 text-sm text-slate-500">
        Loading campaign...
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="mx-auto max-w-5xl py-10 text-sm text-red-700">
        {error || "Campaign not found."}
      </div>
    );
  }

  const ctr =
    campaign.stats.accepted > 0
      ? ((campaign.stats.clicked / campaign.stats.accepted) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {campaign.name}
            </h1>
            <Badge variant={campaign.status === "completed" ? "success" : "default"}>
              {campaign.status}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">{campaign.title}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadCampaign()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          {campaign.status === "draft" ? (
            <Button size="sm" disabled={busy} onClick={() => void handleAction("send")}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Queue &amp; Send
            </Button>
          ) : null}
          {campaign.status === "draft" || campaign.status === "queued" ? (
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void handleAction("cancel")}
            >
              <XCircle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
              Cancel
            </Button>
          ) : null}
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

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Targeted", value: campaign.stats.totalTargeted },
          { label: "Attempted", value: campaign.stats.attempted },
          { label: "Accepted", value: campaign.stats.accepted },
          { label: "Failed", value: campaign.stats.failed },
          { label: "Expired (404/410)", value: campaign.stats.expired },
          { label: "Clicks (CTR)", value: `${campaign.stats.clicked} (${ctr}%)` },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">{stat.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-slate-900">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payload &amp; Credit Summary</CardTitle>
          <CardDescription>
            Accepted-to-click rate is computed as clicks / accepted push requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-700">
          <p>
            <span className="font-medium text-slate-900">Body:</span> {campaign.body}
          </p>
          <p>
            <span className="font-medium text-slate-900">Destination URL:</span>{" "}
            <span className="font-mono text-xs">{campaign.destinationUrl}</span>
          </p>
          <p>
            <span className="font-medium text-slate-900">Credits Reserved:</span>{" "}
            {campaign.creditsReserved} &middot;{" "}
            <span className="font-medium text-slate-900">Credits Charged:</span>{" "}
            {campaign.creditsCharged}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
