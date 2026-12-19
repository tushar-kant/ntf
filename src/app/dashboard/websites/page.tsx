"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe, KeyRound, Plus, Trash2 } from "lucide-react";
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
  status: string;
  createdAt: string;
}

export default function WebsitesPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [method, setMethod] = useState<"dns" | "file">("dns");
  const [creating, setCreating] = useState(false);

  const [oneTimeCredentials, setOneTimeCredentials] = useState<{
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
        body: JSON.stringify({ name, domain, verificationMethod: method }),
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
        publicProjectId: json.data.project.publicProjectId,
        secretKeyOnce: json.data.secretKeyOnce,
        verificationTokenOnce: json.data.verificationTokenOnce,
      });
      setName("");
      setDomain("");
      await loadProjects();
    } catch {
      setError("Network error while creating website.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(projectId: string) {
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Websites</h1>
        <p className="mt-1 text-sm text-slate-600">
          Add your website domain to generate a public project ID, server secret, and
          domain verification token.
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

      {oneTimeCredentials ? (
        <Card className="border-emerald-300 bg-emerald-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-900">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Save your one-time project credentials
            </CardTitle>
            <CardDescription className="text-emerald-800">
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
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Add Website</CardTitle>
          <CardDescription>
            Each website is strictly scoped to your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="space-y-1">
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="site-domain" className="block text-xs font-medium text-slate-700">
                Domain
              </label>
              <input
                id="site-domain"
                type="text"
                required
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="example.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="verify-method" className="block text-xs font-medium text-slate-700">
                Verification
              </label>
              <div className="flex gap-2">
                <select
                  id="verify-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as "dns" | "file")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900"
                >
                  <option value="dns">DNS TXT</option>
                  <option value="file">File</option>
                </select>
                <Button type="submit" disabled={creating} className="shrink-0">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {creating ? "Adding..." : "Add"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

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
            <p className="text-sm text-slate-500">Loading your websites...</p>
          ) : projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-10 text-center">
              <Globe className="h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-900">No websites yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Add your first domain above to generate integration credentials.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{project.name}</span>
                      <Badge
                        variant={
                          project.verificationStatus === "verified" ? "success" : "warning"
                        }
                      >
                        {project.verificationStatus}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {project.domain} &middot;{" "}
                      <span className="font-mono text-xs">{project.publicProjectId}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/dashboard/websites/${project.id}/setup`}
                      className={buttonClassName({ variant: "outline", size: "sm" })}
                    >
                      Setup &amp; Verify
                    </Link>
                    <Link
                      href={`/dashboard/websites/${project.id}`}
                      className={buttonClassName({ variant: "primary", size: "sm" })}
                    >
                      Manage
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDelete(project.id)}
                      aria-label={`Delete ${project.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                      Delete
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
