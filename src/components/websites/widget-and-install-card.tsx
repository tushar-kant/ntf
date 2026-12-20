"use client";

import { useEffect, useState } from "react";
import { BellRing, Check, Download, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DEFAULT_OPT_IN_WIDGET,
  generateWordPressPluginPhp,
} from "@/lib/widget-helpers";

interface WidgetState {
  enabled: boolean;
  style: "bell" | "banner" | "card";
  position: "bottom-right" | "bottom-left" | "top";
  promptText: string;
  buttonText: string;
  accentColor: string;
  delaySeconds: number;
  repromptHours: number;
}

export function WidgetAndInstallCard({
  projectId,
  publicProjectId,
}: {
  projectId: string;
  publicProjectId: string;
}) {
  const [widget, setWidget] = useState<WidgetState>(DEFAULT_OPT_IN_WIDGET);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const appOrigin =
    typeof window !== "undefined" ? window.location.origin : "https://notifybuff.com";

  useEffect(() => {
    fetch(`/api/projects/${projectId}/widget`)
      .then((r) => r.json())
      .then((json: { success: boolean; data?: { widget: Partial<WidgetState> } }) => {
        if (json.success && json.data?.widget) {
          setWidget({ ...DEFAULT_OPT_IN_WIDGET, ...json.data.widget });
        }
      })
      .catch(() => {});
  }, [projectId]);

  async function handleSaveWidget() {
    setSaving(true);
    setSavedNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/widget`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(widget),
      });
      const json = (await res.json()) as { success: boolean };
      if (res.ok && json.success) {
        setSavedNotice("No-code widget settings saved! Visitors will see it automatically.");
      }
    } finally {
      setSaving(false);
    }
  }

  function handleDownloadWpPlugin() {
    const php = generateWordPressPluginPhp(appOrigin, publicProjectId);
    const blob = new Blob([php], { type: "application/x-php" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "notifybuff-web-push.php";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-indigo-600" />
                3. No-Code Opt-In Widget Builder
              </CardTitle>
              <CardDescription>
                Collect push subscribers automatically with zero JavaScript. Customize your bell, banner, or card prompt.
              </CardDescription>
            </div>
            <Badge variant={widget.enabled ? "success" : "neutral"}>
              {widget.enabled ? "Auto-Enabled" : "Disabled"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={widget.enabled}
              onChange={(e) =>
                setWidget((prev) => ({ ...prev, enabled: e.target.checked }))
              }
            />
            Automatically show opt-in prompt to new visitors
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Widget Style
              </label>
              <select
                value={widget.style}
                onChange={(e) =>
                  setWidget((prev) => ({
                    ...prev,
                    style: e.target.value as WidgetState["style"],
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="bell">Floating Bell</option>
                <option value="card">Slide-In Card</option>
                <option value="banner">Top Banner</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Position
              </label>
              <select
                value={widget.position}
                onChange={(e) =>
                  setWidget((prev) => ({
                    ...prev,
                    position: e.target.value as WidgetState["position"],
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top">Top</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Delay (Seconds)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={widget.delaySeconds}
                onChange={(e) =>
                  setWidget((prev) => ({
                    ...prev,
                    delaySeconds: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Re-show After Dismiss (Hours)
              </label>
              <input
                type="number"
                min={0}
                max={720}
                value={widget.repromptHours}
                onChange={(e) =>
                  setWidget((prev) => ({
                    ...prev,
                    repromptHours: Math.max(0, Math.min(720, Number(e.target.value) || 0)),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                0 = never re-show after dismiss. Always hidden once accepted.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Prompt Message
              </label>
              <input
                type="text"
                maxLength={120}
                value={widget.promptText}
                onChange={(e) =>
                  setWidget((prev) => ({ ...prev, promptText: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Accent Color
              </label>
              <input
                type="color"
                value={widget.accentColor}
                onChange={(e) =>
                  setWidget((prev) => ({ ...prev, accentColor: e.target.value }))
                }
                className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              />
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
              Widget Preview ({widget.style})
            </p>
            {widget.style === "bell" ? (
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-1">
                  <span
                    className="inline-flex h-12 w-12 items-center justify-center rounded-full text-white shadow-md"
                    style={{ backgroundColor: widget.accentColor }}
                  >
                    <BellRing className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-slate-900/85 px-2 py-0.5 text-[9px] text-slate-300">
                    Powered by{" "}
                    <a
                      href={appOrigin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-white hover:underline"
                    >
                      NotifyBuff
                    </a>
                  </span>
                </div>
                <span className="text-xs text-slate-600">
                  Tooltip: &ldquo;{widget.promptText}&rdquo;
                </span>
              </div>
            ) : widget.style === "banner" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-900 px-4 py-2.5 text-white">
                <span className="text-xs font-medium">{widget.promptText}</span>
                <div className="flex items-center gap-3">
                  <span
                    className="rounded-md px-3 py-1 text-xs font-semibold text-white"
                    style={{ backgroundColor: widget.accentColor }}
                  >
                    {widget.buttonText}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Powered by{" "}
                    <a
                      href={appOrigin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-slate-200 hover:underline"
                    >
                      NotifyBuff
                    </a>
                  </span>
                </div>
              </div>
            ) : (
              <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-900">
                  {widget.promptText}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <span
                    className="rounded-md px-3 py-1.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: widget.accentColor }}
                  >
                    {widget.buttonText}
                  </span>
                  <span className="text-xs text-slate-400">Later</span>
                </div>
                <p className="mt-2.5 border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                  Powered by{" "}
                  <a
                    href={appOrigin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold hover:underline"
                    style={{ color: widget.accentColor }}
                  >
                    NotifyBuff
                  </a>
                </p>
              </div>
            )}
          </div>

          {savedNotice && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              {savedNotice}
            </p>
          )}

          <div>
            <Button type="button" onClick={handleSaveWidget} disabled={saving}>
              {saving ? "Saving..." : "Save Widget Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 1-Click WordPress & Shopify Zero-FTP Helpers */}
      <Card>
        <CardHeader>
          <CardTitle>4. Zero-FTP Helpers (WordPress &amp; Shopify)</CardTitle>
          <CardDescription>
            Skip manual file uploads—use our 1-file WordPress plugin or Shopify proxy snippet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                1-Click WordPress Plugin
              </p>
              <p className="text-xs text-slate-600">
                Automatically serves <code>/notifybuff-sw.js</code> and embeds the SDK in your footer.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadWpPlugin}>
              <Download className="h-3.5 w-3.5" />
              Download notifybuff-web-push.php
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
