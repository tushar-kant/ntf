"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Coins,
  Image as ImageIcon,
  Monitor,
  Plus,
  Send,
  Smartphone,
  Smile,
  Trash2,
  Users,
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

interface ActionButtonDraft {
  action: string;
  title: string;
  url: string;
}

interface EstimateData {
  projectName: string;
  projectDomain: string;
  verificationStatus: string;
  estimatedAudience: number;
  estimatedCredits: number;
  availableCredits: number;
  sufficientCredits: boolean;
  availableBrowsers: string[];
  availableTags?: string[];
}

const QUICK_EMOJIS = ["🔥", "🎉", "⚡", "🎁", "🚀", "✨", "⏰", "🛍️"];

export default function NewCampaignStudioPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const cloneFromId = searchParams.get("from");

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [actions, setActions] = useState<ActionButtonDraft[]>([]);

  const [audienceType, setAudienceType] = useState<"all" | "browser" | "recent" | "tag">("all");
  const [audienceBrowser, setAudienceBrowser] = useState("");
  const [audienceTag, setAudienceTag] = useState("");
  const [recentDays, setRecentDays] = useState(7);

  const [scheduleMode, setScheduleMode] = useState<"now" | "later">("now");
  const [scheduledLocal, setScheduledLocal] = useState("");
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(false);

  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [confirmedSend, setConfirmedSend] = useState(false);

  const [estimate, setEstimate] = useState<EstimateData | null>(null);
  const [loadingEstimate, setLoadingEstimate] = useState(true);
  const [sendingTest, setSendingTest] = useState(false);
  const [testNotice, setTestNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load cloned campaign if ?from=<campaignId>
  useEffect(() => {
    if (!cloneFromId) return;
    fetch(`/api/projects/${projectId}/campaigns/${cloneFromId}`)
      .then((res) => res.json())
      .then((json: {
        success: boolean;
        data?: {
          campaign: {
            name: string;
            title: string;
            body: string;
            destinationUrl: string;
            iconUrl?: string;
            imageUrl?: string;
            actions?: Array<{ action: string; title: string; url?: string }>;
            audience?: { type: "all" | "browser" | "recent"; browser?: string; recentDays?: number };
          };
        };
      }) => {
        const c = json.data?.campaign;
        if (!c) return;
        setName(`${c.name} (Copy)`.slice(0, 100));
        setTitle(c.title);
        setBody(c.body);
        setDestinationUrl(c.destinationUrl);
        setIconUrl(c.iconUrl || "");
        setImageUrl(c.imageUrl || "");
        setActions(
          (c.actions ?? []).map((a, i) => ({
            action: a.action || `btn_${i + 1}`,
            title: a.title,
            url: a.url || "",
          }))
        );
        if (c.audience?.type) {
          setAudienceType(c.audience.type);
          if (c.audience.browser) setAudienceBrowser(c.audience.browser);
          if (c.audience.recentDays) setRecentDays(c.audience.recentDays);
        }
      })
      .catch(() => {});
  }, [cloneFromId, projectId]);

  // Fetch live audience & credit estimate whenever targeting changes
  useEffect(() => {
    let active = true;
    setLoadingEstimate(true);
    const qs = new URLSearchParams({ audienceType });
    if (audienceType === "browser" && audienceBrowser) {
      qs.set("browser", audienceBrowser);
    }
    if (audienceType === "tag" && audienceTag) {
      qs.set("tag", audienceTag);
    }
    if (audienceType === "recent") {
      qs.set("recentDays", String(recentDays));
    }

    fetch(`/api/projects/${projectId}/campaigns/estimate?${qs.toString()}`)
      .then((res) => res.json())
      .then((json: { success: boolean; data?: { estimate: EstimateData } }) => {
        if (!active) return;
        if (json.success && json.data?.estimate) {
          setEstimate(json.data.estimate);
          if (!destinationUrl && json.data.estimate.projectDomain) {
            const dom = json.data.estimate.projectDomain;
            setDestinationUrl(
              dom.startsWith("localhost") ? `http://${dom}` : `https://${dom}`
            );
          }
          if (
            audienceType === "browser" &&
            !audienceBrowser &&
            json.data.estimate.availableBrowsers.length > 0
          ) {
            setAudienceBrowser(json.data.estimate.availableBrowsers[0]);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingEstimate(false);
      });

    return () => {
      active = false;
    };
  }, [projectId, audienceType, audienceBrowser, audienceTag, recentDays]);

  function addEmojiToTitle(emoji: string) {
    setTitle((prev) => `${prev}${prev ? " " : ""}${emoji}`.slice(0, 100));
  }

  function addEmojiToBody(emoji: string) {
    setBody((prev) => `${prev}${prev ? " " : ""}${emoji}`.slice(0, 240));
  }

  function handleAddActionButton() {
    if (actions.length >= 2) return;
    setActions((prev) => [
      ...prev,
      { action: `action_${prev.length + 1}`, title: "", url: "" },
    ]);
  }

  function handleRemoveActionButton(index: number) {
    setActions((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleTestToSelf() {
    setSendingTest(true);
    setError(null);
    setTestNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/test-push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Test Preview Notification",
          body: body.trim() || "Testing your NotifyBuff campaign layout (0 credits used).",
          destinationUrl: destinationUrl.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { testNotificationsRemaining: number };
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message || "Could not send test notification.");
        return;
      }
      setTestNotice(
        `Test notification sent (0 credits used • ${json.data?.testNotificationsRemaining ?? 0} free tests left).`
      );
    } catch {
      setError("Network error while sending test notification.");
    } finally {
      setSendingTest(false);
    }
  }

  async function submitCampaign(sendNow: boolean) {
    setError(null);
    if (sendNow && !confirmedSend) {
      setError("Please confirm the campaign launch summary before sending.");
      return;
    }

    let scheduledAtIso: string | undefined;
    if (scheduleMode === "later") {
      if (!scheduledLocal) {
        setError("Select a future date and time to schedule this campaign.");
        return;
      }
      const parsedDate = new Date(scheduledLocal);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
        setError("Scheduled time must be in the future.");
        return;
      }
      scheduledAtIso = parsedDate.toISOString();
    }

    setSubmitting(true);
    try {
      const cleanActions = actions
        .filter((a) => a.title.trim())
        .slice(0, 2)
        .map((a, idx) => ({
          action: a.action || `action_${idx + 1}`,
          title: a.title.trim(),
          url: a.url.trim() || undefined,
        }));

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
          actions: cleanActions,
          audience: {
            type: audienceType,
            browser: audienceType === "browser" ? audienceBrowser : undefined,
            recentDays: audienceType === "recent" ? recentDays : undefined,
            tag: audienceType === "tag" ? audienceTag : undefined,
          },
          quietHours: quietHoursEnabled
            ? { enabled: true, startHour: 22, endHour: 8 }
            : undefined,
          scheduledAt: scheduledAtIso || "",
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
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Campaign Studio
            </h1>
            <Badge variant="neutral">Draft</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Compose, preview across devices, target your audience, and estimate credits before launch.
          </p>
        </div>

        <Link
          href={`/dashboard/websites/${projectId}/campaigns`}
          className={buttonClassName({ variant: "outline", size: "sm" })}
        >
          Back to Campaigns
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {testNotice ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{testNotice}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: Campaign Composer */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Campaign Composer</CardTitle>
            <CardDescription>
              Craft your message, add rich media or action buttons, and choose who receives it.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <label htmlFor="c-name" className="block text-sm font-medium text-slate-700">
                Internal Campaign Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Weekend Flash Sale"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="c-title" className="block text-sm font-medium text-slate-700">
                  Notification Title
                </label>
                <span className="text-xs text-slate-400">{title.length}/100</span>
              </div>
              <input
                id="c-title"
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Your weekend sale starts now!"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <Smile className="mr-1 h-3.5 w-3.5 text-slate-400" />
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={`t-${em}`}
                    type="button"
                    onClick={() => addEmojiToTitle(em)}
                    className="rounded border border-slate-200 px-1.5 py-0.5 text-xs hover:bg-slate-100"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="c-body" className="block text-sm font-medium text-slate-700">
                  Message
                </label>
                <span className="text-xs text-slate-400">{body.length}/240</span>
              </div>
              <textarea
                id="c-body"
                required
                rows={3}
                maxLength={240}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Discover exclusive offers and save on your favourite products."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <Smile className="mr-1 h-3.5 w-3.5 text-slate-400" />
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={`b-${em}`}
                    type="button"
                    onClick={() => addEmojiToBody(em)}
                    className="rounded border border-slate-200 px-1.5 py-0.5 text-xs hover:bg-slate-100"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="c-url" className="block text-sm font-medium text-slate-700">
                Destination URL
              </label>
              <input
                id="c-url"
                type="url"
                required
                value={destinationUrl}
                onChange={(e) => setDestinationUrl(e.target.value)}
                placeholder="https://example.com/sale"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Icon & Hero Image */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-icon" className="block text-sm font-medium text-slate-700">
                  Icon URL (Optional)
                </label>
                <input
                  id="c-icon"
                  type="url"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="https://example.com/icon.png"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="c-image" className="block text-sm font-medium text-slate-700">
                  Hero Image URL (Optional)
                </label>
                <input
                  id="c-image"
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/banner.jpg"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="rounded-lg border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Action Buttons (Up to 2)
                  </p>
                  <p className="text-xs text-slate-500">
                    Add clickable CTA buttons inside the push notification.
                  </p>
                </div>
                {actions.length < 2 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddActionButton}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Button
                  </Button>
                )}
              </div>

              {actions.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {actions.map((btn, idx) => (
                    <div
                      key={btn.action}
                      className="grid grid-cols-1 gap-2 rounded-md bg-slate-50 p-2.5 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        maxLength={40}
                        placeholder={`Button ${idx + 1} label (e.g. Shop Now)`}
                        value={btn.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setActions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: val } : item
                            )
                          );
                        }}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-5"
                      />
                      <input
                        type="url"
                        placeholder="Optional button URL"
                        value={btn.url}
                        onChange={(e) => {
                          const val = e.target.value;
                          setActions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, url: val } : item
                            )
                          );
                        }}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-6"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveActionButton(idx)}
                        className="inline-flex items-center justify-center rounded border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-red-600 sm:col-span-1"
                        aria-label="Remove button"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Audience Selection */}
            <div className="rounded-lg border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-900">Target Audience</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: "all", label: "All Active" },
                  { id: "tag", label: "Filter by Tag" },
                  { id: "browser", label: "By Browser" },
                  { id: "recent", label: "Recent" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAudienceType(opt.id as "all" | "browser" | "recent" | "tag")
                    }
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      audienceType === opt.id
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {audienceType === "tag" && (
                <div className="mt-3">
                  <label className="block text-xs font-medium text-slate-600">
                    Subscriber Tag
                  </label>
                  <input
                    type="text"
                    value={audienceTag}
                    onChange={(e) => setAudienceTag(e.target.value)}
                    list="available-tags-list"
                    placeholder="e.g., vip or electronics"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <datalist id="available-tags-list">
                    {(estimate?.availableTags ?? []).map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>
              )}

              {audienceType === "browser" && (
                <div className="mt-3">
                  <label className="block text-xs font-medium text-slate-600">
                    Browser
                  </label>
                  <select
                    value={audienceBrowser}
                    onChange={(e) => setAudienceBrowser(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {(estimate?.availableBrowsers.length
                      ? estimate.availableBrowsers
                      : ["Chrome", "Firefox", "Edge", "Safari"]
                    ).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {audienceType === "recent" && (
                <div className="mt-3">
                  <label className="block text-xs font-medium text-slate-600">
                    Subscribed within last
                  </label>
                  <select
                    value={recentDays}
                    onChange={(e) => setRecentDays(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={14}>Last 14 days</option>
                    <option value={30}>Last 30 days</option>
                  </select>
                </div>
              )}
            </div>

            {/* Schedule for Later */}
            <div className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <CalendarClock className="h-4 w-4 text-indigo-600" />
                  Delivery Timing
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setScheduleMode("now")}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      scheduleMode === "now"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    Send Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleMode("later")}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      scheduleMode === "later"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    Schedule for Later
                  </button>
                </div>
              </div>

              {scheduleMode === "later" && (
                <div className="mt-3">
                  <input
                    type="datetime-local"
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <label className="mt-3 flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={quietHoursEnabled}
                  onChange={(e) => setQuietHoursEnabled(e.target.checked)}
                />
                Respect subscriber timezone quiet hours (skip 10 PM – 8 AM local time; unused credits refunded)
              </label>
            </div>
          </CardContent>
        </Card>

        {/* RIGHT: Live Preview & Launch Summary */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Live Notification Preview</CardTitle>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                      previewDevice === "desktop"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                      previewDevice === "mobile"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Mobile
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className={`mx-auto rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white shadow-lg ${
                  previewDevice === "mobile" ? "max-w-[300px]" : "w-full"
                }`}
              >
                <div className="flex items-start gap-3">
                  {iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={iconUrl}
                      alt="Notification icon"
                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
                      <BellRing className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate font-medium">
                        {estimate?.projectName || "Your Store"}
                      </span>
                      <span>now</span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {title.trim() || "Your weekend sale starts now!"}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {body.trim() ||
                        "Discover exclusive offers and save on your favourite products."}
                    </p>
                  </div>
                </div>

                {imageUrl ? (
                  <div className="mt-3 overflow-hidden rounded-lg border border-slate-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt="Notification banner"
                      className="h-32 w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-700 py-3 text-[11px] text-slate-500">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Optional hero image preview
                  </div>
                )}

                {actions.some((a) => a.title.trim()) && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-800 pt-2.5">
                    {actions
                      .filter((a) => a.title.trim())
                      .map((a) => (
                        <span
                          key={a.action}
                          className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-indigo-300"
                        >
                          {a.title}
                        </span>
                      ))}
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={handleTestToSelf}
                disabled={sendingTest}
              >
                <BellRing className="h-3.5 w-3.5" />
                {sendingTest
                  ? "Sending Test..."
                  : "Send Test Notification to Yourself (0 Credits)"}
              </Button>
            </CardContent>
          </Card>

          {/* Live Audience & Credit Estimate */}
          <Card>
            <CardHeader>
              <CardTitle>Audience &amp; Credit Estimate</CardTitle>
              <CardDescription>
                Live estimate from your database. Credits are charged only per accepted delivery.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Users className="h-4 w-4 text-indigo-600" />
                  Estimated audience
                </span>
                <span className="font-bold text-slate-900">
                  {loadingEstimate
                    ? "Calculating..."
                    : `${(estimate?.estimatedAudience ?? 0).toLocaleString("en-IN")} subscribers`}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Coins className="h-4 w-4 text-indigo-600" />
                  Estimated credits
                </span>
                <span className="font-bold text-slate-900">
                  {loadingEstimate
                    ? "..."
                    : (estimate?.estimatedCredits ?? 0).toLocaleString("en-IN")}
                </span>
              </div>

              {estimate && !estimate.sufficientCredits && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  You have{" "}
                  <strong>{estimate.availableCredits.toLocaleString("en-IN")}</strong>{" "}
                  credits, which is below the estimated{" "}
                  <strong>{estimate.estimatedCredits.toLocaleString("en-IN")}</strong>.{" "}
                  <Link href="/dashboard/billing" className="font-semibold underline">
                    Top up credits
                  </Link>
                </div>
              )}

              {estimate && estimate.verificationStatus !== "verified" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  Website domain is not verified yet.{" "}
                  <Link
                    href={`/dashboard/websites/${projectId}/setup`}
                    className="font-semibold underline"
                  >
                    Verify domain
                  </Link>{" "}
                  before sending live.
                </div>
              )}

              <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                <input
                  type="checkbox"
                  checked={confirmedSend}
                  onChange={(e) => setConfirmedSend(e.target.checked)}
                  className="mt-0.5 rounded border-amber-400"
                />
                <span>
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-amber-600" />
                  I confirm launching this campaign to{" "}
                  <strong>
                    {(estimate?.estimatedAudience ?? 0).toLocaleString("en-IN")}
                  </strong>{" "}
                  subscribers (unused/failed credits are refunded automatically).
                </span>
              </label>

              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Button
                  type="button"
                  className="flex-1"
                  disabled={submitting || !name.trim() || !title.trim() || !body.trim()}
                  onClick={() => void submitCampaign(true)}
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? "Launching..."
                    : scheduleMode === "later"
                      ? "Schedule Campaign"
                      : "Launch Campaign"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting || !name.trim() || !title.trim() || !body.trim()}
                  onClick={() => void submitCampaign(false)}
                >
                  Save Draft
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
