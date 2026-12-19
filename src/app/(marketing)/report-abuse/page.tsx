"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReportAbusePage() {
  const [domain, setDomain] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [reason, setReason] = useState("Spam or unsolicited notifications");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmittedId(null);

    try {
      const res = await fetch("/api/abuse-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain, reporterEmail, reason, details }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { reportId: string };
        error?: { message?: string };
      };

      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Could not submit report.");
        return;
      }

      setSubmittedId(json.data.reportId);
      setDomain("");
      setDetails("");
    } catch {
      setError("Network error while submitting report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Report Abuse</CardTitle>
          <CardDescription>
            Report a website using NotifyBuff for spam, phishing, or policy violations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {submittedId ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Report submitted (ID: {submittedId}). Our team will review it promptly.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {error}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label htmlFor="abuse-domain" className="block text-sm font-medium text-slate-700">
                  Website Domain
                </label>
                <input
                  id="abuse-domain"
                  type="text"
                  required
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="offending-site.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="abuse-email" className="block text-sm font-medium text-slate-700">
                  Your Email <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <input
                  id="abuse-email"
                  type="email"
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="abuse-reason" className="block text-sm font-medium text-slate-700">
                  Reason
                </label>
                <select
                  id="abuse-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option>Spam or unsolicited notifications</option>
                  <option>Phishing or deceptive content</option>
                  <option>Malware or harmful destination URL</option>
                  <option>Other policy violation</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="abuse-details" className="block text-sm font-medium text-slate-700">
                  Details
                </label>
                <textarea
                  id="abuse-details"
                  required
                  minLength={10}
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe the notification content or behavior..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Abuse Report"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
