"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  Download,
  FlaskConical,
  Globe,
  Play,
  Search,
  Terminal,
  Webhook,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getFrameworkSdkGuides,
  getIntegrationRecipes,
} from "@/lib/developer-guides";

interface ProjectItem {
  id: string;
  name: string;
  domain: string;
  publicProjectId: string;
  framework?: string;
  isSandbox?: boolean;
}

interface ApiLogItem {
  id: string;
  projectId?: string;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  source: string;
  errorCode?: string;
  detail?: string;
  createdAt: string;
}

type DevTab = "sdks" | "playground" | "webhooks" | "logs" | "recipes";

function CopyCodeBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

export default function DeveloperHubPage() {
  const [tab, setTab] = useState<DevTab>("sdks");
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedFw, setSelectedFw] = useState<
    "nextjs" | "react" | "vue" | "wordpress" | "php" | "vanilla"
  >("nextjs");

  // Playground state
  const [pgEndpoint, setPgEndpoint] = useState("/api/health");
  const [pgLoading, setPgLoading] = useState(false);
  const [pgResult, setPgResult] = useState<{
    status: number;
    durationMs: number;
    body: string;
  } | null>(null);

  // Webhook state
  const [whUrl, setWhUrl] = useState("");
  const [whEnabled, setWhEnabled] = useState(false);
  const [whEvents, setWhEvents] = useState<string[]>([
    "subscription.created",
    "campaign.completed",
  ]);
  const [whSecretOnce, setWhSecretOnce] = useState<string | null>(null);
  const [whHasSecret, setWhHasSecret] = useState(false);
  const [whSaving, setWhSaving] = useState(false);
  const [whMessage, setWhMessage] = useState<string | null>(null);

  // Logs state
  const [logs, setLogs] = useState<ApiLogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logStatus, setLogStatus] = useState("");
  const [logSource, setLogSource] = useState("");
  const [logEndpoint, setLogEndpoint] = useState("");
  const [logFrom, setLogFrom] = useState("");
  const [logTo, setLogTo] = useState("");

  // Sandbox state
  const [creatingSandbox, setCreatingSandbox] = useState(false);
  const [sandboxNotice, setSandboxNotice] = useState<string | null>(null);

  const appOrigin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null,
    [projects, selectedProjectId]
  );

  const sdkGuides = useMemo(
    () =>
      getFrameworkSdkGuides(
        appOrigin,
        activeProject?.publicProjectId || "nb_your_project_id"
      ),
    [appOrigin, activeProject?.publicProjectId]
  );

  const recipes = useMemo(
    () =>
      getIntegrationRecipes(
        appOrigin,
        activeProject?.publicProjectId || "nb_your_project_id"
      ),
    [appOrigin, activeProject?.publicProjectId]
  );

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects");
      const json = (await res.json()) as {
        success: boolean;
        data?: { projects: ProjectItem[] };
      };
      const list = json.data?.projects ?? [];
      setProjects(list);
      if (list.length > 0 && !selectedProjectId) {
        setSelectedProjectId(list[0].id);
      }
    } catch {
      // ignore
    }
  }, [selectedProjectId]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!activeProject) return;
    if (activeProject.framework) {
      const fw = activeProject.framework;
      if (fw === "nextjs" || fw === "react" || fw === "vue" || fw === "wordpress" || fw === "php") {
        setSelectedFw(fw);
      } else {
        setSelectedFw("vanilla");
      }
    }
    fetch(`/api/projects/${activeProject.id}/webhook`)
      .then((r) => r.json())
      .then(
        (json: {
          success: boolean;
          data?: {
            webhook: {
              url: string;
              enabled: boolean;
              events: string[];
              hasSecret: boolean;
            };
          };
        }) => {
          if (json.success && json.data?.webhook) {
            setWhUrl(json.data.webhook.url);
            setWhEnabled(json.data.webhook.enabled);
            setWhEvents(json.data.webhook.events);
            setWhHasSecret(json.data.webhook.hasSecret);
          }
        }
      )
      .catch(() => {});
  }, [activeProject]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const qs = new URLSearchParams();
      if (selectedProjectId) qs.set("projectId", selectedProjectId);
      if (logStatus) qs.set("status", logStatus);
      if (logSource) qs.set("source", logSource);
      if (logEndpoint) qs.set("endpoint", logEndpoint);
      if (logFrom) qs.set("from", logFrom);
      if (logTo) qs.set("to", logTo);

      const res = await fetch(`/api/developer/logs?${qs.toString()}`);
      const json = (await res.json()) as {
        success: boolean;
        data?: { logs: ApiLogItem[] };
      };
      if (json.success && json.data?.logs) {
        setLogs(json.data.logs);
      }
    } finally {
      setLogsLoading(false);
    }
  }, [selectedProjectId, logStatus, logSource, logEndpoint, logFrom, logTo]);

  useEffect(() => {
    if (tab === "logs") {
      void fetchLogs();
    }
  }, [tab, fetchLogs]);

  async function runPlayground() {
    setPgLoading(true);
    const start = performance.now();
    try {
      const res = await fetch(pgEndpoint);
      const text = await res.text();
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // keep raw
      }
      setPgResult({
        status: res.status,
        durationMs: Math.round(performance.now() - start),
        body: formatted,
      });
    } catch {
      setPgResult({
        status: 0,
        durationMs: Math.round(performance.now() - start),
        body: "Network error",
      });
    } finally {
      setPgLoading(false);
    }
  }

  async function saveWebhook(rotateSecret = false) {
    if (!activeProject) return;
    setWhSaving(true);
    setWhMessage(null);
    try {
      const res = await fetch(`/api/projects/${activeProject.id}/webhook`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: whUrl,
          enabled: whEnabled,
          events: whEvents,
          rotateSecret,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { webhook: { secretOnce?: string } };
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setWhMessage(json.error?.message || "Failed to save webhook.");
        return;
      }
      if (json.data?.webhook.secretOnce) {
        setWhSecretOnce(json.data.webhook.secretOnce);
        setWhHasSecret(true);
      }
      setWhMessage("Webhook settings saved.");
    } finally {
      setWhSaving(false);
    }
  }

  async function triggerTestWebhook() {
    if (!activeProject) return;
    setWhSaving(true);
    setWhMessage(null);
    try {
      const res = await fetch(`/api/projects/${activeProject.id}/webhook`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { result: { delivered: boolean; statusCode: number } };
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setWhMessage(json.error?.message || "Test webhook failed.");
        return;
      }
      setWhMessage(
        json.data?.result.delivered
          ? `Test webhook delivered (HTTP ${json.data.result.statusCode}).`
          : `Webhook endpoint returned HTTP ${json.data?.result.statusCode ?? 502}.`
      );
    } finally {
      setWhSaving(false);
    }
  }

  async function handleCreateSandbox() {
    setCreatingSandbox(true);
    setSandboxNotice(null);
    try {
      const res = await fetch("/api/developer/sandbox", { method: "POST" });
      const json = (await res.json()) as {
        success: boolean;
        data?: { project: ProjectItem };
      };
      if (json.success && json.data?.project) {
        await loadProjects();
        setSelectedProjectId(json.data.project.id);
        setSandboxNotice(
          `Sandbox project ready (${json.data.project.publicProjectId}) on ${json.data.project.domain}.`
        );
      }
    } finally {
      setCreatingSandbox(false);
    }
  }

  const playgroundPresets = useMemo(() => {
    const pid = activeProject?.id || "";
    const pubId = activeProject?.publicProjectId || "";
    return [
      { label: "GET /api/health", value: "/api/health" },
      { label: "GET /api/projects", value: "/api/projects" },
      { label: "GET /api/onboarding/status", value: "/api/onboarding/status" },
      ...(pid
        ? [
            {
              label: "GET Campaign Estimate",
              value: `/api/projects/${pid}/campaigns/estimate`,
            },
          ]
        : []),
      ...(pubId
        ? [
            {
              label: "GET SDK Config",
              value: `/api/sdk/config/${pubId}`,
            },
          ]
        : []),
    ];
  }, [activeProject]);

  const activeSdk = sdkGuides.find((g) => g.id === selectedFw) ?? sdkGuides[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Developer Hub
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Framework SDKs, TypeScript types, live API playground, webhooks, logs, and sandbox testing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {projects.length > 0 && (
            <select
              value={activeProject?.id || ""}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.publicProjectId})
                </option>
              ))}
            </select>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCreateSandbox}
            disabled={creatingSandbox}
          >
            <FlaskConical className="h-4 w-4" />
            {creatingSandbox ? "Creating..." : "Sandbox Project"}
          </Button>
        </div>
      </div>

      {sandboxNotice && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          {sandboxNotice}
        </div>
      )}

      {/* Active Project Quick Strip */}
      {activeProject && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Globe className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {activeProject.name}
                </span>
                <Badge variant={activeProject.isSandbox ? "default" : "neutral"}>
                  {activeProject.isSandbox ? "Sandbox (Test Only)" : "Production"}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">{activeProject.domain}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Project ID:</span>
            <code className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-800">
              {activeProject.publicProjectId}
            </code>
            <CopyCodeBtn text={activeProject.publicProjectId} />
          </div>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {[
          { id: "sdks", label: "SDK & Setup", icon: Code2 },
          { id: "recipes", label: "Recipes", icon: BookOpen },
          { id: "webhooks", label: "Webhooks", icon: Webhook },
          { id: "playground", label: "API Playground", icon: Terminal },
          { id: "logs", label: "Logs & Errors", icon: Activity },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as DevTab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Framework SDKs & Step-by-Step Guide */}
      {tab === "sdks" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>3-Step Integration Guide</CardTitle>
                  <CardDescription>
                    Pick your tech stack and follow these 3 steps to connect{" "}
                    <span className="font-medium text-slate-900">
                      {activeProject?.name || "your website"}
                    </span>
                    .
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="/notifybuff-sw.js"
                    download="notifybuff-sw.js"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    notifybuff-sw.js
                  </a>
                  <a
                    href="/notifybuff.d.ts"
                    download
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    notifybuff.d.ts (Types)
                  </a>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Stack Selector */}
              <div className="flex flex-wrap gap-2">
                {sdkGuides.map((fw) => (
                  <button
                    key={fw.id}
                    type="button"
                    onClick={() => setSelectedFw(fw.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      selectedFw === fw.id
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {fw.name}
                  </button>
                ))}
              </div>

              {/* Step 1: Service Worker */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      1
                    </span>
                    <p className="text-sm font-semibold text-slate-900">
                      {selectedFw === "wordpress"
                        ? "Install the 1-file WordPress plugin (or place notifybuff-sw.js at root)"
                        : "Place notifybuff-sw.js at your website root"}
                    </p>
                  </div>
                  <a
                    href="/notifybuff-sw.js"
                    download="notifybuff-sw.js"
                    className={buttonClassName({ variant: "outline", size: "sm" })}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download SW
                  </a>
                </div>
                <p className="mt-1.5 pl-8 text-xs text-slate-600">
                  {selectedFw === "nextjs" || selectedFw === "react" || selectedFw === "vue" || selectedFw === "php"
                    ? "Save inside your public/ folder so https://yourdomain.com/notifybuff-sw.js returns 200 OK."
                    : selectedFw === "wordpress"
                      ? "Upload our 1-file plugin from Website Setup, or place notifybuff-sw.js in public_html/."
                      : "Upload notifybuff-sw.js alongside your index.html at your domain root."}
                </p>
              </div>

              {/* Step 2: Paste SDK Snippet */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      2
                    </span>
                    <p className="text-sm font-semibold text-slate-900">
                      Add the {activeSdk.name} snippet
                    </p>
                  </div>
                  <CopyCodeBtn text={activeSdk.code} />
                </div>
                <p className="mt-1.5 pl-8 text-xs text-slate-600">{activeSdk.description}</p>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                  <code>{activeSdk.code}</code>
                </pre>
              </div>

              {/* Step 3: Verify & Test */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                        3
                      </span>
                      <p className="text-sm font-semibold text-slate-900">
                        Verify integration &amp; send a free test push
                      </p>
                    </div>
                    <p className="mt-1 pl-8 text-xs text-slate-600">
                      Run the Automatic Setup Checker to confirm HTTPS, VAPID, service worker, and SDK loading.
                    </p>
                  </div>
                  {activeProject ? (
                    <div className="flex flex-wrap items-center gap-2 pl-8 sm:pl-0">
                      <Link
                        href={`/dashboard/onboarding?projectId=${activeProject.id}&step=4`}
                        className={buttonClassName({ variant: "primary", size: "sm" })}
                      >
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        Run Auto-Checker
                      </Link>
                      <Link
                        href={`/dashboard/websites/${activeProject.id}/setup`}
                        className={buttonClassName({ variant: "outline", size: "sm" })}
                      >
                        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                        Website Setup
                      </Link>
                    </div>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick SDK Methods Reference */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Optional Browser SDK Methods</CardTitle>
              <CardDescription>
                The no-code bell works automatically—use these only if you want custom buttons, tags, or event triggers.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  title: "Prompt Opt-In",
                  code: "window.NotifyBuff?.subscribe()",
                  desc: "Trigger browser push permission from your own button.",
                },
                {
                  title: "Tag Subscribers",
                  code: 'window.NotifyBuff?.setTags({ plan: "pro" })',
                  desc: "Segment users for targeted push campaigns.",
                },
                {
                  title: "Track Events",
                  code: 'window.NotifyBuff?.trackEvent("cart_abandoned")',
                  desc: "Fire automated push drips based on user actions.",
                },
              ].map((m) => (
                <div key={m.title} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                    {m.title}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">{m.desc}</p>
                  <code className="mt-2 block overflow-x-auto rounded bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-100">
                    {m.code}
                  </code>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: API Playground */}
      {tab === "playground" && (
        <Card>
          <CardHeader>
            <CardTitle>Interactive API Playground</CardTitle>
            <CardDescription>
              Test NotifyBuff endpoints live using your authenticated session.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {playgroundPresets.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPgEndpoint(p.value)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={pgEndpoint}
                onChange={(e) => setPgEndpoint(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
              <Button type="button" onClick={runPlayground} disabled={pgLoading}>
                <Play className="h-4 w-4" />
                {pgLoading ? "Running..." : "Send Request"}
              </Button>
            </div>

            {pgResult && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <Badge variant={pgResult.status >= 200 && pgResult.status < 300 ? "success" : "error"}>
                    HTTP {pgResult.status}
                  </Badge>
                  <span className="text-slate-500">{pgResult.durationMs} ms</span>
                </div>
                <pre className="max-h-96 overflow-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                  <code>{pgResult.body}</code>
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: Webhooks */}
      {tab === "webhooks" && (
        <Card>
          <CardHeader>
            <CardTitle>Webhook Events</CardTitle>
            <CardDescription>
              Receive signed HMAC-SHA256 POST requests (<code>X-NotifyBuff-Signature</code>) when subscriptions or campaigns change.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!activeProject ? (
              <p className="text-sm text-slate-500">Create a website or sandbox project first.</p>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Webhook Endpoint URL
                  </label>
                  <input
                    type="url"
                    value={whUrl}
                    onChange={(e) => setWhUrl(e.target.value)}
                    placeholder="https://api.yourapp.com/webhooks/notifybuff"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={whEnabled}
                    onChange={(e) => setWhEnabled(e.target.checked)}
                  />
                  Enable webhook deliveries for {activeProject.name}
                </label>

                <div>
                  <p className="text-sm font-medium text-slate-700">Subscribed Events</p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      "subscription.created",
                      "subscription.unsubscribed",
                      "campaign.completed",
                      "campaign.failed",
                    ].map((evt) => (
                      <label
                        key={evt}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono"
                      >
                        <input
                          type="checkbox"
                          checked={whEvents.includes(evt)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setWhEvents((prev) => [...prev, evt]);
                            } else {
                              setWhEvents((prev) => prev.filter((item) => item !== evt));
                            }
                          }}
                        />
                        {evt}
                      </label>
                    ))}
                  </div>
                </div>

                {whSecretOnce && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Signing Secret (shown once):</strong>{" "}
                    <code className="font-mono">{whSecretOnce}</code>
                  </div>
                )}

                {whMessage && (
                  <p className="text-xs font-medium text-indigo-700">{whMessage}</p>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => void saveWebhook(false)} disabled={whSaving}>
                    Save Webhook
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void saveWebhook(true)}
                    disabled={whSaving}
                  >
                    {whHasSecret ? "Rotate Signing Secret" : "Generate Signing Secret"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={triggerTestWebhook}
                    disabled={whSaving || !whUrl}
                  >
                    Send Test Event
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: API Logs & SDK Diagnostics */}
      {tab === "logs" && (
        <Card>
          <CardHeader>
            <CardTitle>API Logs &amp; SDK Diagnostics</CardTitle>
            <CardDescription>
              Filter webhook deliveries, SDK errors, and diagnostic reports by status, endpoint, project, and time.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              <select
                value={logStatus}
                onChange={(e) => setLogStatus(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="">All Statuses</option>
                <option value="2xx">2xx Success</option>
                <option value="4xx">4xx Client Error</option>
                <option value="5xx">5xx Server Error</option>
              </select>
              <select
                value={logSource}
                onChange={(e) => setLogSource(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="">All Sources</option>
                <option value="diagnostic">SDK Diagnostics</option>
                <option value="webhook">Webhooks</option>
                <option value="sdk">SDK</option>
                <option value="api">API</option>
              </select>
              <input
                type="text"
                placeholder="Endpoint filter..."
                value={logEndpoint}
                onChange={(e) => setLogEndpoint(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
              <input
                type="date"
                value={logFrom}
                onChange={(e) => setLogFrom(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={logTo}
                  onChange={(e) => setLogTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <Button type="button" size="sm" onClick={fetchLogs} disabled={logsLoading}>
                  <Search className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {logsLoading ? (
              <p className="text-sm text-slate-500">Loading logs...</p>
            ) : logs.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No matching logs yet. Trigger a test webhook or SDK diagnostic to see events here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-2 font-medium">Time</th>
                      <th className="pb-2 font-medium">Source</th>
                      <th className="pb-2 font-medium">Method &amp; Endpoint</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2 pr-3 whitespace-nowrap text-slate-500">
                          {new Date(l.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge variant="neutral">{l.source}</Badge>
                        </td>
                        <td className="py-2 pr-3 font-mono text-slate-800">
                          {l.method} {l.endpoint}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge variant={l.statusCode < 400 ? "success" : "error"}>
                            {l.statusCode}
                          </Badge>
                        </td>
                        <td className="py-2 text-slate-600">
                          {l.errorCode ? `${l.errorCode}: ` : ""}
                          {l.detail || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 5: Integration Recipes */}
      {tab === "recipes" && (
        <div className="grid grid-cols-1 gap-6">
          {recipes.map((recipe) => (
            <Card key={recipe.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Badge variant="default" className="mb-1.5">
                      {recipe.category}
                    </Badge>
                    <CardTitle>{recipe.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {recipe.summary}
                    </CardDescription>
                  </div>
                  <CopyCodeBtn text={recipe.code} />
                </div>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                  <code>{recipe.code}</code>
                </pre>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
