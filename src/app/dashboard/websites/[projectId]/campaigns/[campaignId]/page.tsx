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
    shown?: number;
    clicked: number;
    dismissed?: number;
  };
  createdAt: string;
  completedAt?: string;
}

interface DeliveryItem {
  id: string;
  status: string;
  providerStatusCode?: number;
  errorCode?: string;
  attempts: number;
  attemptedAt?: string;
}

export default function CampaignDetailPage() {
  const params = useParams<{ projectId: string; campaignId: string }>();
  const { projectId, campaignId } = params;

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCampaign = useCallback(async () => {
    try {
      const [cRes, dRes] = await Promise.all([
        fetch(`/api/projects/${projectId}/campaigns/${campaignId}`),
        fetch(`/api/projects/${projectId}/campaigns/${campaignId}/deliveries`),
      ]);
      const json = (await cRes.json()) as {
        success: boolean;
        data?: { campaign: CampaignDetail };
        error?: { message?: string };
      };
      if (!cRes.ok || !json.success || !json.data) {
        setError(json.error?.message || "Failed to load campaign.");
        return;
      }
      setError(null);
      setCampaign(json.data.campaign);
      const dJson = (await dRes.json()) as {
        success: boolean;
        data?: { deliveries: DeliveryItem[] };
      };
      if (dRes.ok && dJson.success && dJson.data) {
        setDeliveries(dJson.data.deliveries);
      }
    } catch {
      setError("Network error while loading campaign.");
    } finally {
      setLoading(false);
    }
  }, [projectId, campaignId]);

  useEffect(() => {
    if (!campaign || (campaign.status !== "queued" && campaign.status !== "sending")) {
      return;
    }

    const es = new EventSource(
      `/api/projects/${projectId}/campaigns/${campaignId}/stream`
    );
    es.onmessage = (event) => {
      try {
        const update = JSON.parse(event.data) as {
          status: string;
          stats: CampaignDetail["stats"];
          creditsCharged: number;
          completedAt?: string;
        };
        setCampaign((prev) =>
          prev
            ? {
                ...prev,
                status: update.status,
                stats: update.stats,
                creditsCharged: update.creditsCharged,
                completedAt: update.completedAt,
              }
            : prev
        );
        if (
          update.status === "completed" ||
          update.status === "failed" ||
          update.status === "cancelled"
        ) {
          es.close();
          void loadCampaign();
        }
      } catch {
        // ignore parse errors
      }
    };
    es.onerror = () => {
      es.close();
    };

    return () => {
      es.close();
    };
  }, [campaign?.status, projectId, campaignId, loadCampaign]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/projects/${projectId}/campaigns/${campaignId}`).then((r) =>
        r.json().then((json) => ({ ok: r.ok, json }))
      ),
      fetch(`/api/projects/${projectId}/campaigns/${campaignId}/deliveries`).then((r) =>
        r.json().then((json) => ({ ok: r.ok, json }))
      ),
    ])
      .then(([cResp, dResp]) => {
        if (!active) return;
        const parsed = cResp.json as {
          success: boolean;
          data?: { campaign: CampaignDetail };
          error?: { message?: string };
        };
        if (!cResp.ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load campaign.");
          return;
        }
        setCampaign(parsed.data.campaign);
        const dParsed = dResp.json as {
          success: boolean;
          data?: { deliveries: DeliveryItem[] };
        };
        if (dResp.ok && dParsed.success && dParsed.data) {
          setDeliveries(dParsed.data.deliveries);
        }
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

  const shownCount = campaign.stats.shown ?? 0;
  const dismissedCount = campaign.stats.dismissed ?? 0;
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

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: "Targeted", value: campaign.stats.totalTargeted },
          { label: "Attempted", value: campaign.stats.attempted },
          { label: "Accepted", value: campaign.stats.accepted },
          { label: "Shown", value: shownCount },
          { label: "Clicks (CTR)", value: `${campaign.stats.clicked} (${ctr}%)` },
          { label: "Cleared", value: dismissedCount },
          { label: "Failed", value: campaign.stats.failed },
          { label: "Expired (404/410)", value: campaign.stats.expired },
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

      <Card>
        <CardHeader>
          <CardTitle>Delivery Attempts</CardTitle>
          <CardDescription>
            Normalized per-subscription push service responses (latest 100).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {deliveries.length === 0 ? (
            <p className="text-sm text-slate-500">No delivery records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">HTTP Code</th>
                    <th className="py-2 pr-4">Diagnostic</th>
                    <th className="py-2 text-right">Attempted At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deliveries.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2 pr-4">
                        <Badge
                          variant={
                            d.status === "accepted"
                              ? "success"
                              : d.status === "expired"
                              ? "warning"
                              : "error"
                          }
                        >
                          {d.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 font-mono text-xs text-slate-600">
                        {d.providerStatusCode ?? "-"}
                      </td>
                      <td className="py-2 pr-4 font-mono text-xs text-slate-600">
                        {d.errorCode || "OK"}
                      </td>
                      <td className="py-2 text-right text-xs text-slate-500">
                        {d.attemptedAt ? new Date(d.attemptedAt).toLocaleString() : "-"}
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
