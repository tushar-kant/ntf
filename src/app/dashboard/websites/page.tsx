"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Globe,
  KeyRound,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Wrench,
  Zap,
} from "lucide-react";
import {
  INTEGRATION_FRAMEWORKS,
  getFrameworkLabel,
  parseWebsiteInput,
} from "@/lib/onboarding";
import type { IntegrationFramework } from "@/models/Project";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ProjectItem {
  id: string;
  name: string;
  domain: string;
  publicProjectId: string;
  verificationStatus: string;
  verificationMethod: string;
  framework?: IntegrationFramework;
  isSandbox?: boolean;
  status: string;
  createdAt: string;
}

function CopyIdPill({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {}
      }}
      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 hover:bg-slate-100"
      title="Copy Public Project ID"
    >
      <span>{value}</span>
      {copied ? (
        <Check className="h-3 w-3 text-emerald-600" />
      ) : (
        <Copy className="h-3 w-3 text-slate-400" />
      )}
    </button>
  );
}

export default function WebsitesPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [method, setMethod] = useState<"dns" | "file">("dns");
  const [framework, setFramework] = useState<IntegrationFramework>("nextjs");
  const [creating, setCreating] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const [oneTimeCredentials, setOneTimeCredentials] = useState<{
    projectId: string;
    framework: IntegrationFramework;
    publicProjectId: string;
    secretKeyOnce: string;
    verificationTokenOnce: string;
  } | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects");
      const json = (await res.json()) as {
        success: boolean;
        data?: { projects: ProjectItem[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Failed to load websites.");
        return;
      }
      setError(null);
      setProjects(json.data.projects);
    } catch {
      setError("Network error while loading websites.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/projects")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: { projects: ProjectItem[] };
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load websites.");
          return;
        }
        setProjects(parsed.data.projects);
      })
      .catch(() => {
        if (active) setError("Network error while loading websites.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    setOneTimeCredentials(null);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, domain, verificationMethod: method, framework }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: {
          project: ProjectItem;
          secretKeyOnce: string;
          verificationTokenOnce: string;
        };
        error?: { message?: string };
      };

      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Could not create website.");
        return;
      }

      setOneTimeCredentials({
        projectId: json.data.project.id,
        framework: json.data.project.framework ?? framework,
        publicProjectId: json.data.project.publicProjectId,
        secretKeyOnce: json.data.secretKeyOnce,
        verificationTokenOnce: json.data.verificationTokenOnce,
      });
      setName("");
      setDomain("");
      setShowAddForm(false);
      await loadProjects();
    } catch {
      setError("Network error while creating website.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(projectId: string, projectName: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${projectName}" and all its campaigns/subscribers? This cannot be undone.`)
    ) {
      return;
    }
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message || "Could not delete website.");
        return;
      }
      await loadProjects();
    } catch {
      setError("Network error while deleting website.");
    }
  }

  const parsedDomain = parseWebsiteInput(domain);
  const isFormVisible = showAddForm || (!loading && projects.length === 0);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Websites</h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Connect your domains, configure your opt-in bell, and manage push campaigns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={isFormVisible ? "outline" : "primary"}
            size="sm"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {isFormVisible && projects.length > 0 ? "Close Form" : "Add Website"}
          </Button>
          <Link
            href="/dashboard/onboarding"
            className={buttonClassName({ variant: "outline", size: "sm" })}
          >
            <Compass className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            Guided Setup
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

      {oneTimeCredentials ? (
        <Card className="border-emerald-300 bg-emerald-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-emerald-900">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Save your one-time project credentials
            </CardTitle>
            <CardDescription className="text-xs text-emerald-800">
              The secret key is shown once and stored as a hash on the server.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 font-mono text-xs text-slate-900">
            <div>
              <span className="font-semibold">Public Project ID:</span>{" "}
              {oneTimeCredentials.publicProjectId}
            </div>
            <div className="break-all">
              <span className="font-semibold">Server Secret Key:</span>{" "}
              {oneTimeCredentials.secretKeyOnce}
            </div>
            <div className="break-all">
              <span className="font-semibold">Verification Token:</span>{" "}
              {oneTimeCredentials.verificationTokenOnce}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 font-sans">
              <Link
                href={`/dashboard/onboarding?projectId=${oneTimeCredentials.projectId}&step=3`}
                className={buttonClassName({ variant: "primary", size: "sm" })}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Continue in Guided Setup ({getFrameworkLabel(oneTimeCredentials.framework)})
              </Link>
              <Link
                href={`/dashboard/websites/${oneTimeCredentials.projectId}/setup`}
                className={buttonClassName({ variant: "outline", size: "sm" })}
              >
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Open Website Setup
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {isFormVisible ? (
        <Card className="border-indigo-200/80 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Add a New Website</CardTitle>
            <CardDescription className="text-xs">
              Pick your tech stack so Guided Setup &amp; Website Setup tailor the exact steps for you.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="site-name" className="block text-xs font-medium text-slate-700">
                  Website Name
                </label>
                <input
                  id="site-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Blog"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="site-domain" className="block text-xs font-medium text-slate-700">
                  Website URL or Domain
                </label>
                <input
                  id="site-domain"
                  type="text"
                  required
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                {domain.trim() && parsedDomain.valid ? (
                  <p className="text-[11px] text-emerald-700">
                    Detected: <span className="font-mono font-semibold">{parsedDomain.domain}</span>
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="site-stack" className="block text-xs font-medium text-slate-700">
                  Tech Stack
                </label>
                <select
                  id="site-stack"
                  value={framework}
                  onChange={(e) => setFramework(e.target.value as IntegrationFramework)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {INTEGRATION_FRAMEWORKS.map((fw) => (
                    <option key={fw.id} value={fw.id}>
                      {fw.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="verify-method" className="block text-xs font-medium text-slate-700">
                  Verification Method
                </label>
                <select
                  id="verify-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as "dns" | "file")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="dns">DNS TXT Record</option>
                  <option value="file">Hosted Verification File</option>
                </select>
              </div>

              <div className="flex items-center justify-end border-t border-slate-100 pt-3 sm:col-span-2">
                <Button type="submit" disabled={creating} size="sm" className="w-full sm:w-auto">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {creating ? "Creating..." : "Create Website"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Your Websites</CardTitle>
          <CardDescription>
            {loading
              ? "Loading websites..."
              : `${projects.length} website${projects.length === 1 ? "" : "s"} registered`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-36 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-12 text-center">
              <Globe className="h-9 w-9 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-900">No websites connected yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Use the Guided Setup Wizard or add your first domain above.
              </p>
              <Link
                href="/dashboard/onboarding"
                className={buttonClassName({
                  variant: "primary",
                  size: "sm",
                  className: "mt-4",
                })}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Start Guided Setup
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {projects.map((project) => {
                const isVerified = project.verificationStatus === "verified";
                return (
                  <div
                    key={project.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-indigo-200 hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <Globe className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/dashboard/websites/${project.id}`}
                              className="font-semibold text-slate-900 hover:text-indigo-700"
                            >
                              {project.name}
                            </Link>
                            <Badge variant={isVerified ? "success" : "warning"}>
                              {isVerified ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <ShieldAlert className="h-3 w-3" />
                              )}
                              {project.verificationStatus}
                            </Badge>
                            {project.isSandbox ? (
                              <Badge variant="default">Sandbox</Badge>
                            ) : null}
                            <Badge variant="neutral">
                              {getFrameworkLabel(project.framework)}
                            </Badge>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {project.domain}
                          </p>
                          <div className="mt-1.5">
                            <CopyIdPill value={project.publicProjectId} />
                          </div>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleDelete(project.id, project.name)}
                        aria-label={`Delete ${project.name}`}
                        title={`Delete ${project.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Link
                          href={`/dashboard/websites/${project.id}/campaigns`}
                          className={buttonClassName({
                            variant: "outline",
                            size: "sm",
                            className: "w-full justify-center",
                          })}
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          Campaigns
                        </Link>
                        <Link
                          href={`/dashboard/websites/${project.id}/automations`}
                          className={buttonClassName({
                            variant: "outline",
                            size: "sm",
                            className: "w-full justify-center",
                          })}
                        >
                          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                          Automations
                        </Link>
                        <Link
                          href={`/dashboard/websites/${project.id}/setup`}
                          className={buttonClassName({
                            variant: "outline",
                            size: "sm",
                            className: "w-full justify-center",
                          })}
                        >
                          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                          Setup
                        </Link>
                        <Link
                          href={`/dashboard/onboarding?projectId=${project.id}`}
                          className={buttonClassName({
                            variant: "outline",
                            size: "sm",
                            className: "w-full justify-center",
                          })}
                        >
                          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                          Guided
                        </Link>
                      </div>
                      <Link
                        href={`/dashboard/websites/${project.id}`}
                        className={buttonClassName({
                          variant: "primary",
                          size: "sm",
                          className: "w-full justify-center",
                        })}
                      >
                        Manage Website
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
