"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, BellRing, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewCampaignPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const router = useRouter();

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [confirmedSend, setConfirmedSend] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitCampaign(sendNow: boolean) {
    setError(null);
    if (sendNow && !confirmedSend) {
      setError("Please confirm that sending cannot be undone before queuing.");
      return;
    }

    setSubmitting(true);
    try {
      const createRes = await fetch(`/api/projects/${projectId}/campaigns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          title,
          body,
          destinationUrl,
          iconUrl,
          imageUrl,
        }),
      });
      const createJson = (await createRes.json()) as {
        success: boolean;
        data?: { campaign: { id: string } };
        error?: { message?: string };
      };

      if (!createRes.ok || !createJson.success || !createJson.data) {
        setError(createJson.error?.message || "Failed to create campaign.");
        return;
      }

      const campaignId = createJson.data.campaign.id;

      if (sendNow) {
        const sendRes = await fetch(
          `/api/projects/${projectId}/campaigns/${campaignId}/send`,
          { method: "POST" }
        );
        const sendJson = (await sendRes.json()) as {
          success: boolean;
          error?: { message?: string };
        };
        if (!sendRes.ok || !sendJson.success) {
          setError(sendJson.error?.message || "Draft saved, but send failed.");
          return;
        }
      }

      router.push(`/dashboard/websites/${projectId}/campaigns/${campaignId}`);
      router.refresh();
    } catch {
      setError("Network error while saving campaign.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          New Push Campaign
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Targets all active subscribers. Credits are charged only for accepted deliveries.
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Compose Notification</CardTitle>
            <CardDescription>
              Use HTTPS URLs (localhost HTTP is allowed during local development).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="c-name" className="block text-sm font-medium text-slate-700">
                Internal Campaign Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="December Product Update"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="c-title" className="block text-sm font-medium text-slate-700">
                Notification Title <span className="text-xs text-slate-400">(max 100)</span>
              </label>
              <input
                id="c-title"
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="New release is live!"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="c-body" className="block text-sm font-medium text-slate-700">
                Message Body <span className="text-xs text-slate-400">(max 240)</span>
              </label>
              <textarea
                id="c-body"
                required
                rows={3}
                maxLength={240}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Check out the latest improvements on our site."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="c-dest" className="block text-sm font-medium text-slate-700">
                Destination URL
              </label>
              <input
                id="c-dest"
                type="url"
                required
                value={destinationUrl}
                onChange={(e) => setDestinationUrl(e.target.value)}
                placeholder="https://example.com/updates"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="c-icon" className="block text-sm font-medium text-slate-700">
                  Icon URL <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <input
                  id="c-icon"
                  type="url"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="https://example.com/icon.png"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="c-image" className="block text-sm font-medium text-slate-700">
                  Banner Image URL <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <input
                  id="c-image"
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/banner.jpg"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Sending cannot be undone once processed.</p>
                  <label className="mt-2 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmedSend}
                      onChange={(e) => setConfirmedSend(e.target.checked)}
                    />
                    <span>I confirm I want to queue this notification for active subscribers.</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                onClick={() => void submitCampaign(true)}
                disabled={submitting || !name || !title || !body || !destinationUrl}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {submitting ? "Queuing..." : "Queue & Send Now"}
              </Button>
              <Button
                variant="outline"
                onClick={() => void submitCampaign(false)}
                disabled={submitting || !name || !title || !body || !destinationUrl}
              >
                Save as Draft
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Live Notification Preview */}
        <Card className="lg:col-span-2 h-fit">
          <CardHeader>
            <CardTitle>Browser Preview</CardTitle>
            <CardDescription>Approximate appearance on desktop browsers.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-xs">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <BellRing className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {title || "Notification title"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {body || "Your notification message body will appear here."}
                  </p>
                  <p className="mt-2 truncate font-mono text-[11px] text-slate-400">
                    {destinationUrl || "https://example.com/updates"}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
