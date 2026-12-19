"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  freeCredits: number;
  paidCredits: number;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refreshUsers() {
    try {
      const res = await fetch("/api/admin/users");
      const json = (await res.json()) as {
        success: boolean;
        data?: { users: AdminUser[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Failed to load users.");
        return;
      }
      setError(null);
      setUsers(json.data.users);
    } catch {
      setError("Network error while loading users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/users")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: { users: AdminUser[] };
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load users.");
          return;
        }
        setUsers(parsed.data.users);
      })
      .catch(() => {
        if (active) setError("Network error while loading users.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateUser(payload: {
    userId: string;
    status?: "active" | "suspended";
    role?: "user" | "admin";
    creditDelta?: number;
    reason?: string;
  }) {
    setBusyId(payload.userId);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message || "Failed to update user.");
        return;
      }
      await refreshUsers();
    } catch {
      setError("Network error while updating user.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Users &amp; Credits
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect accounts, grant bonus credits, and suspend or restore access.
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
          <CardTitle>All Accounts</CardTitle>
          <CardDescription>
            {loading ? "Loading..." : `${users.length} registered account(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading users...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">User</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4 text-right">Credits (Free / Paid)</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{u.name}</div>
                        <div className="text-xs text-slate-500">
                          {u.email}
                          {u.phone ? ` · ${u.phone}` : ""}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={u.role === "admin" ? "default" : "neutral"}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={u.status === "active" ? "success" : "error"}>
                          {u.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs text-slate-700">
                        {u.freeCredits.toLocaleString("en-IN")} /{" "}
                        {u.paidCredits.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === u.id}
                            onClick={() =>
                              void updateUser({
                                userId: u.id,
                                creditDelta: 500,
                                reason: "Admin bonus grant (+500 credits)",
                              })
                            }
                          >
                            +500 cr
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === u.id}
                            onClick={() =>
                              void updateUser({
                                userId: u.id,
                                status: u.status === "active" ? "suspended" : "active",
                              })
                            }
                          >
                            {u.status === "active" ? "Suspend" : "Activate"}
                          </Button>
                        </div>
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
