"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AbuseReportItem {
  id: string;
  domain: string;
  reporterEmail: string;
  reason: string;
  details: string;
  status: "open" | "reviewed" | "resolved";
  createdAt: string;
}

export default function AdminAbuseReportsPage() {
  const [reports, setReports] = useState<AbuseReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refresh() {
    try {
      const res = await fetch("/api/admin/abuse-reports");
      const json = (await res.json()) as {
        success: boolean;
        data?: { reports: AbuseReportItem[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Failed to load abuse reports.");
        return;
      }
      setError(null);
      setReports(json.data.reports);
    } catch {
      setError("Network error while loading abuse reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/abuse-reports")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: { reports: AbuseReportItem[] };
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load abuse reports.");
          return;
        }
        setReports(parsed.data.reports);
      })
      .catch(() => {
        if (active) setError("Network error while loading abuse reports.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function setStatus(reportId: string, status: "open" | "reviewed" | "resolved") {
    setBusyId(reportId);
    try {
      const res = await fetch("/api/admin/abuse-reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, status }),
      });
      if (res.ok) {
        await refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Abuse Reports
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review spam or policy violation reports submitted against customer domains.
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

      <Card>
        <CardHeader>
          <CardTitle>Submitted Reports</CardTitle>
          <CardDescription>
            {loading ? "Loading..." : `${reports.length} report(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading reports...</p>
          ) : reports.length === 0 ? (
            <p className="text-sm text-slate-500">No abuse reports submitted.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        {r.domain}
                      </span>
                      <Badge
                        variant={
                          r.status === "resolved"
                            ? "success"
                            : r.status === "reviewed"
                            ? "default"
                            : "warning"
                        }
                      >
                        {r.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium text-slate-800">{r.reason}</p>
                    <p className="text-sm text-slate-600">{r.details}</p>
                    <p className="text-xs text-slate-400">
                      {r.reporterEmail ? `Reporter: ${r.reporterEmail} · ` : ""}
                      {new Date(r.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === r.id}
                      onClick={() => void setStatus(r.id, "reviewed")}
                    >
                      Mark Reviewed
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busyId === r.id}
                      onClick={() => void setStatus(r.id, "resolved")}
                    >
                      Resolve
                    </Button>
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
