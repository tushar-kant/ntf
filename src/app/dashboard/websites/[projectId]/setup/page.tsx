"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { WidgetAndInstallCard } from "@/components/websites/widget-and-install-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SetupConfig {
  project: {
    id: string;
    name: string;
    domain: string;
    publicProjectId: string;
    verificationStatus: string;
    verificationMethod: "dns" | "file";
    vapidPublicKey?: string;
  };
  verificationToken: string;
}

export default function ProjectSetupPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [config, setConfig] = useState<SetupConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [method, setMethod] = useState<"dns" | "file">("dns");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/projects/${projectId}/public-config`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: SetupConfig;
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Failed to load setup configuration.");
          return;
        }
        setConfig(parsed.data);
        setMethod(parsed.data.project.verificationMethod);
      })
      .catch(() => {
        if (active) setError("Network error while loading setup.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  async function handleVerify() {
    setVerifying(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { verified: boolean; reason?: string; project: SetupConfig["project"] };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Verification request failed.");
        return;
      }

      if (json.data.verified) {
        setMessage("Domain verified! This website is ready for production push setup.");
      } else {
        setError(json.data.reason || "Verification check did not match yet.");
      }

      setConfig((prev) =>
        prev ? { ...prev, project: json.data!.project } : prev
      );
    } catch {
      setError("Network error while verifying domain.");
    } finally {
      setVerifying(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl py-10 text-sm text-slate-500">
        Loading setup instructions...
      </div>
    );
  }

  if (!config) {
    return (
      <div className="mx-auto max-w-4xl py-10 text-sm text-red-700">
        {error || "Project not found."}
      </div>
    );
  }

  const isVerified = config.project.verificationStatus === "verified";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Setup &amp; Verification — {config.project.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Domain: <span className="font-medium text-slate-900">{config.project.domain}</span>
          </p>
        </div>
        <Badge variant={isVerified ? "success" : "warning"}>
          {isVerified ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {config.project.verificationStatus}
        </Badge>
      </div>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {/* Step 1: Domain Verification */}
      <Card>
        <CardHeader>
          <CardTitle>1. Verify Domain Ownership</CardTitle>
          <CardDescription>
            Choose DNS TXT or a hosted verification file. Only verified domains can
            send production campaigns.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button
              variant={method === "dns" ? "primary" : "outline"}
              size="sm"
              onClick={() => setMethod("dns")}
            >
              DNS TXT Record
            </Button>
            <Button
              variant={method === "file" ? "primary" : "outline"}
              size="sm"
              onClick={() => setMethod("file")}
            >
              Verification File
            </Button>
          </div>

          {method === "dns" ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="font-medium text-slate-900">
                Add this TXT record to {config.project.domain}:
              </p>
              <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-3 font-mono text-xs text-slate-100">
                {config.verificationToken}
              </pre>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="font-medium text-slate-900">
                Serve this exact token at{" "}
                <code className="font-mono text-xs">
                  https://{config.project.domain}/.well-known/notifybuff-verify.txt
                </code>
                :
              </p>
              <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-3 font-mono text-xs text-slate-100">
                {config.verificationToken}
              </pre>
            </div>
          )}

          <Button onClick={() => void handleVerify()} disabled={verifying}>
            {verifying ? "Checking..." : "Verify Domain Now"}
          </Button>
        </CardContent>
      </Card>

      {/* Step 2: Service Worker & SDK */}
      <Card>
        <CardHeader>
          <CardTitle>2. Service Worker &amp; Browser SDK (Next.js / HTML)</CardTitle>
          <CardDescription>
            Host <code className="font-mono text-xs">notifybuff-sw.js</code> on your own
            origin (for Next.js, place it in <code className="font-mono text-xs">public/</code>).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
              Project Public ID
            </p>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900">
              {config.project.publicProjectId}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
              Public VAPID Key
            </p>
            <div className="break-all rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900">
              {config.project.vapidPublicKey || "Generated on save"}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
              HTML / Next.js Script Tag
            </p>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
              {`<script
  src="${typeof window !== "undefined" ? window.location.origin : "https://cdn.notifybuff.com"}/sdk.js"
  data-project-id="${config.project.publicProjectId}"
  defer>
</script>`}
            </pre>
          </div>
        </CardContent>
      </Card>

      <WidgetAndInstallCard
        projectId={projectId}
        publicProjectId={config.project.publicProjectId}
      />
    </div>
  );
}
