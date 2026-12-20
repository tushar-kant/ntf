"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Pause, Play, Plus, Trash2, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AutomationItem {
  id: string;
  name: string;
  trigger: "subscriber_joined" | "tag_added" | "custom_event";
  triggerTag?: string;
  eventName?: string;
  delayMinutes: number;
  title: string;
  body: string;
  destinationUrl: string;
  status: "active" | "paused";
  stats: {
    triggered: number;
    accepted: number;
    failed: number;
    creditsCharged: number;
  };
}

export default function ProjectAutomationsPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [automations, setAutomations] = useState<AutomationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState<
    "subscriber_joined" | "tag_added" | "custom_event"
  >("subscriber_joined");
  const [triggerTag, setTriggerTag] = useState("");
  const [eventName, setEventName] = useState("");
  const [delayMinutes, setDelayMinutes] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [creating, setCreating] = useState(false);

  const loadAutomations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/automations`);
      const json = (await res.json()) as {
        success: boolean;
        data?: { automations: AutomationItem[] };
        error?: { message?: string };
      };
      if (json.success && json.data?.automations) {
        setAutomations(json.data.automations);
      } else {
        setError(json.error?.message || "Failed to load automations.");
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadAutomations();
  }, [loadAutomations]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/automations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          trigger,
          triggerTag: trigger === "tag_added" ? triggerTag : undefined,
          eventName: trigger === "custom_event" ? eventName : undefined,
          delayMinutes,
          title,
          body,
          destinationUrl,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        setError(json.error?.message || "Failed to create automation.");
        return;
      }
      setName("");
      setTitle("");
      setBody("");
      setTriggerTag("");
      setEventName("");
      await loadAutomations();
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(item: AutomationItem) {
    const nextStatus = item.status === "active" ? "paused" : "active";
    await fetch(`/api/projects/${projectId}/automations/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAutomations();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/projects/${projectId}/automations/${id}`, {
      method: "DELETE",
    });
    await loadAutomations();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Push Automations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Trigger automatic Web Push notifications when subscribers join, receive a tag, or fire an event (1 credit per accepted push).
          </p>
        </div>

        <Link
          href={`/dashboard/websites/${projectId}/campaigns`}
          className={buttonClassName({ variant: "outline", size: "sm" })}
        >
          Back to Campaigns
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-indigo-600" />
            Create Push Automation
          </CardTitle>
          <CardDescription>
            Build welcome messages, tag-based drips, or event-triggered alerts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Automation Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Welcome Push"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Trigger
                </label>
                <select
                  value={trigger}
                  onChange={(e) =>
                    setTrigger(
                      e.target.value as "subscriber_joined" | "tag_added" | "custom_event"
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="subscriber_joined">Subscriber Joined</option>
                  <option value="tag_added">Tag Added</option>
                  <option value="custom_event">Custom Event</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Delay (Minutes)
                </label>
                <input
                  type="number"
                  min={0}
                  max={43200}
                  value={delayMinutes}
                  onChange={(e) => setDelayMinutes(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {trigger === "tag_added" && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tag Name
                </label>
                <input
                  type="text"
                  required
                  value={triggerTag}
                  onChange={(e) => setTriggerTag(e.target.value)}
                  placeholder="e.g., vip"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            {trigger === "custom_event" && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Event Name
                </label>
                <input
                  type="text"
                  required
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="e.g., cart_abandoned"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Push Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Welcome aboard!"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Destination URL
                </label>
                <input
                  type="url"
                  required
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                  placeholder="https://example.com/welcome"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Message Body
              </label>
              <textarea
                rows={2}
                required
                maxLength={240}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Thanks for subscribing! Here is 10% off your first order."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <Button type="submit" disabled={creating}>
              <Plus className="h-4 w-4" />
              {creating ? "Creating..." : "Create Automation"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configured Automations</CardTitle>
          <CardDescription>
            {loading ? "Loading..." : `${automations.length} automation(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {automations.length === 0 ? (
            <p className="text-sm text-slate-500">
              No automations configured yet. Create your first welcome or event-triggered push above.
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {automations.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{a.name}</span>
                      <Badge variant={a.status === "active" ? "success" : "neutral"}>
                        {a.status}
                      </Badge>
                      <Badge variant="default">
                        {a.trigger}
                        {a.triggerTag ? `: ${a.triggerTag}` : ""}
                        {a.eventName ? `: ${a.eventName}` : ""}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {a.title} — Delay: {a.delayMinutes}m
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span>Triggered: {a.stats.triggered}</span>
                    <span>Accepted: {a.stats.accepted}</span>
                    <span>Credits: {a.stats.creditsCharged}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleToggle(a)}
                    >
                      {a.status === "active" ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          Resume
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDelete(a.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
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
