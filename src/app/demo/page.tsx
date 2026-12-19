"use client";

import { useState } from "react";
import Script from "next/script";
import { BellRing, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

declare global {
  interface Window {
    NotifyBuff?: {
      init: (opts: { projectId: string; apiBase?: string; swPath?: string }) => void;
      isSupported: () => boolean;
      getPermission: () => string;
      subscribe: () => Promise<{ subscribed: boolean; permission: string }>;
      unsubscribe: () => Promise<{ unsubscribed: boolean }>;
      getStatus: () => Promise<{
        supported: boolean;
        permission: string;
        subscribed: boolean;
      }>;
    };
  }
}

export default function DemoCustomerSitePage() {
  const [projectId, setProjectId] = useState("");
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const [status, setStatus] = useState<{
    supported: boolean;
    permission: string;
    subscribed: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshStatus() {
    if (!window.NotifyBuff) return;
    const current = await window.NotifyBuff.getStatus();
    setStatus(current);
  }

  async function handleSubscribe() {
    setError(null);
    setMessage(null);
    if (!window.NotifyBuff) {
      setError("NotifyBuff SDK is still loading.");
      return;
    }
    if (!projectId.trim()) {
      setError("Enter a Public Project ID (from Dashboard > Websites) first.");
      return;
    }

    setBusy(true);
    try {
      window.NotifyBuff.init({
        projectId: projectId.trim(),
        apiBase: window.location.origin,
      });
      await window.NotifyBuff.subscribe();
      setMessage("Subscribed! Check your project's subscriber count in the dashboard.");
      await refreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subscription failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnsubscribe() {
    setError(null);
    setMessage(null);
    if (!window.NotifyBuff) return;

    setBusy(true);
    try {
      if (projectId.trim()) {
        window.NotifyBuff.init({
          projectId: projectId.trim(),
          apiBase: window.location.origin,
        });
      }
      await window.NotifyBuff.unsubscribe();
      setMessage("Unsubscribed from push notifications.");
      await refreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unsubscribe failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-14">
      <Script
        src="/sdk.js"
        strategy="afterInteractive"
        onLoad={() => {
          setSdkLoaded(true);
          void refreshStatus();
        }}
      />

      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Badge variant="default" className="mb-2">
              Local Demo Customer Site
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              NotifyBuff Opt-In Test Page
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Simulates an external customer website running{" "}
              <code className="font-mono text-xs">/sdk.js</code> and{" "}
              <code className="font-mono text-xs">/notifybuff-sw.js</code>.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Test Browser Subscription</CardTitle>
            <CardDescription>
              Create a website project with domain <code className="font-mono text-xs">localhost</code>{" "}
              in your dashboard, paste its <code className="font-mono text-xs">nb_...</code>{" "}
              Public Project ID below, and click Enable Notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {message ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{message}</span>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="demo-project-id" className="block text-sm font-medium text-slate-700">
                Public Project ID
              </label>
              <input
                id="demo-project-id"
                type="text"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                placeholder="nb_xxxxxxxxxxxxxxxx"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
              />
            </div>

            {status ? (
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant={status.supported ? "success" : "error"}>
                  Browser Support: {status.supported ? "Yes" : "No"}
                </Badge>
                <Badge variant="neutral">Permission: {status.permission}</Badge>
                <Badge variant={status.subscribed ? "success" : "neutral"}>
                  Subscribed: {status.subscribed ? "Active" : "No"}
                </Badge>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void handleSubscribe()} disabled={busy || !sdkLoaded}>
                <BellRing className="h-4 w-4" aria-hidden="true" />
                {busy ? "Working..." : "Enable Notifications"}
              </Button>
              <Button
                variant="outline"
                onClick={() => void handleUnsubscribe()}
                disabled={busy || !sdkLoaded}
              >
                Unsubscribe
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
