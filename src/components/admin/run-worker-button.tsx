"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RunWorkerButton() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleRun() {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/worker/run", { method: "POST" });
      const json = (await res.json()) as {
        success: boolean;
        data?: { processedJobs: number; completedJobs: number; failedJobs: number };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setResult(json.error?.message || "Worker run failed.");
        return;
      }
      setResult(
        `Processed ${json.data.processedJobs} job(s): ${json.data.completedJobs} completed, ${json.data.failedJobs} failed.`
      );
    } catch {
      setResult("Network error running worker.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" size="sm" onClick={() => void handleRun()} disabled={busy}>
        <Play className="h-3.5 w-3.5" aria-hidden="true" />
        {busy ? "Processing Queue..." : "Run Push Worker Now"}
      </Button>
      {result ? <span className="text-xs text-slate-600">{result}</span> : null}
    </div>
  );
}
