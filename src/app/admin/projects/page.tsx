"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminProject {
  id: string;
  userId: string;
  name: string;
  domain: string;
  publicProjectId: string;
  verificationStatus: string;
  status: "active" | "paused";
  createdAt: string;
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refreshProjects() {
    try {
      const res = await fetch("/api/admin/projects");
      const json = (await res.json()) as {
        success: boolean;
        data?: { projects: AdminProject[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Failed to load projects.");
        return;
      }
      setError(null);
      setProjects(json.data.projects);
    } catch {
      setError("Network error while loading projects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/projects")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: { projects: AdminProject[] };
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load projects.");
          return;
        }
        setProjects(parsed.data.projects);
      })
      .catch(() => {
        if (active) setError("Network error while loading projects.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function toggleStatus(project: AdminProject) {
    setBusyId(project.id);
    setError(null);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          status: project.status === "active" ? "paused" : "active",
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message || "Failed to update project.");
        return;
      }
      await refreshProjects();
    } catch {
      setError("Network error while updating project.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          All Website Projects
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pause or reactivate customer website projects across the platform.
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
          <CardTitle>Projects</CardTitle>
          <CardDescription>
            {loading ? "Loading..." : `${projects.length} website project(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading projects...</p>
          ) : projects.length === 0 ? (
            <p className="text-sm text-slate-500">No website projects created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Website</th>
                    <th className="py-2 pr-4">Verification</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{p.name}</div>
                        <div className="font-mono text-xs text-slate-500">
                          {p.domain} · {p.publicProjectId}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            p.verificationStatus === "verified" ? "success" : "warning"
                          }
                        >
                          {p.verificationStatus}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={p.status === "active" ? "success" : "error"}>
                          {p.status}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === p.id}
                          onClick={() => void toggleStatus(p)}
                        >
                          {p.status === "active" ? "Pause" : "Activate"}
                        </Button>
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
