"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Code2,
  Globe,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User,
  Wallet,
  XCircle,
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

export default function ProfileSettingsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/profile")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: { profile: { name: string; email: string; phone: string } };
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load profile.");
          return;
        }
        setName(parsed.data.profile.name);
        setEmail(parsed.data.profile.email);
        setPhone(parsed.data.profile.phone);
      })
      .catch(() => {
        if (active) setError("Network error while loading profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message || "Unable to save profile.");
        return;
      }
      setMessage("Profile changes saved.");
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  const initials = (name || email || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Profile Identity Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-lg font-bold text-white shadow-sm">
            {loading ? "..." : initials || "U"}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {loading ? "Profile Settings" : name || "Your Profile"}
              </h1>
              <Badge variant="success">Active</Badge>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">
              {email || "Manage your account name and billing contact details."}
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/billing"
          className={buttonClassName({ variant: "outline", size: "sm" })}
        >
          <Wallet className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          Credit Wallet
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Account Form */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4.5 w-4.5 text-indigo-600" aria-hidden="true" />
              Account Details
            </CardTitle>
            <CardDescription>
              Your phone number is used as the billing contact when purchasing credit packs via UPI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3 py-4">
                <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                {message ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{message}</span>
                  </div>
                ) : null}
                {error ? (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                  >
                    <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-email"
                    className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Email address
                  </label>
                  <div className="relative">
                    <input
                      id="profile-email"
                      type="email"
                      disabled
                      value={email}
                      className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 pr-9 text-sm text-slate-500"
                    />
                    <Lock
                      className="absolute top-2.5 right-3 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Your primary login email cannot be changed.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-name"
                    className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-phone"
                    className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Phone number (UPI Billing)
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <Button type="submit" disabled={saving}>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Right: Security & Shortcuts */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4.5 w-4.5 text-emerald-600" aria-hidden="true" />
                Account Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-600">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-slate-900">HTTP-Only JWT Sessions</p>
                <p className="mt-0.5">
                  Your session token is stored in a secure HTTP-only cookie and never exposed to client scripts.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-slate-900">Encrypted VAPID Keys</p>
                <p className="mt-0.5">
                  All website VAPID private keys and webhook secrets are encrypted at rest with AES-256-GCM.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Shortcuts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link
                href="/dashboard/websites"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Globe className="h-4 w-4 text-indigo-600" />
                  Manage Websites
                </span>
                <span className="text-xs text-slate-400">&rarr;</span>
              </Link>
              <Link
                href="/dashboard/developer"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-indigo-600" />
                  Developer Hub &amp; Webhooks
                </span>
                <span className="text-xs text-slate-400">&rarr;</span>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
