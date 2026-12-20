"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  Download,
  Globe,
  ShieldAlert,
} from "lucide-react";
import {
  INTEGRATION_FRAMEWORKS,
  getFrameworkInstructions,
  getFrameworkLabel,
} from "@/lib/onboarding";
import type { IntegrationFramework } from "@/models/Project";
import { WidgetAndInstallCard } from "@/components/websites/widget-and-install-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function CopyFieldBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {label}
        </>
      )}
    </Button>
  );
}

interface SetupConfig {
  project: {
    id: string;
    name: string;
    domain: string;
    publicProjectId: string;
    verificationStatus: string;
    verificationMethod: "dns" | "file";
    framework?: IntegrationFramework;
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
  const [framework, setFramework] = useState<IntegrationFramework>("nextjs");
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
        setFramework(parsed.data.project.framework ?? "nextjs");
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

  async function handleFrameworkChange(nextFramework: IntegrationFramework) {
    setFramework(nextFramework);
    try {
      await fetch(`/api/projects/${projectId}/onboarding`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ framework: nextFramework }),
      });
    } catch {}
  }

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
  const isLocalhost =
    config.project.domain.startsWith("localhost") ||
    config.project.domain.startsWith("127.0.0.1");
  const appOrigin =
    typeof window !== "undefined" ? window.location.origin : "https://notifybuff.com";
  const scriptTag = `<script
  src="${appOrigin}/sdk.js"
  data-project-id="${config.project.publicProjectId}"
  defer>
</script>`;

  function handleDownloadVerificationFile() {
    if (!config) return;
    const blob = new Blob([config.verificationToken], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "notifybuff-verify.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Setup &amp; Verification — {config.project.name}
            </h1>
            <Badge variant={isVerified ? "success" : "warning"}>
              {isVerified ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {config.project.verificationStatus}
            </Badge>
            <Badge variant="neutral">{getFrameworkLabel(framework)}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Domain: <span className="font-medium text-slate-900">{config.project.domain}</span>
            {isLocalhost ? " (Local development mode)" : ""}
          </p>
        </div>

        <Link
          href={`/dashboard/onboarding?projectId=${projectId}&step=3`}
          className={buttonClassName({ variant: "outline", size: "sm" })}
        >
          <Compass className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          Open Guided Setup
        </Link>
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
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-4.5 w-4.5 text-indigo-600" aria-hidden="true" />
            1. Domain Ownership Verification
          </CardTitle>
          <CardDescription>
            {isVerified
              ? "Your domain is verified and ready to send live Web Push campaigns."
              : "Verify ownership via DNS TXT or a hosted file before sending production campaigns."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isVerified ? (
            <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">
                    {config.project.domain} is verified
                  </p>
                  <p className="text-xs text-emerald-800">
                    {isLocalhost
                      ? "Localhost domains verify automatically for local testing."
                      : `Verified via ${config.project.verificationMethod.toUpperCase()} check.`}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => void handleVerify()} disabled={verifying}>
                {verifying ? "Re-checking..." : "Re-verify"}
              </Button>
            </div>
          ) : (
            <>
              {isLocalhost ? (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3.5 text-xs text-indigo-900">
                  <strong>Localhost Dev Mode:</strong> No DNS record needed—click{" "}
                  <strong>Verify Domain Now</strong> below to verify immediately.
                </div>
              ) : null}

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
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-semibold text-slate-900">
                    Add this TXT record in your DNS provider (Cloudflare, Namecheap, GoDaddy):
                  </p>
                  <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-3">
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">Type</span>
                      <p className="font-mono font-bold text-slate-900">TXT</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">Host / Name</span>
                      <p className="font-mono font-bold text-slate-900">@ (root)</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">TTL</span>
                      <p className="font-mono text-slate-700">Auto / 300s</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2.5 text-slate-100">
                    <code className="overflow-x-auto font-mono text-xs">
                      {config.verificationToken}
                    </code>
                    <CopyFieldBtn text={config.verificationToken} />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      Upload this file to{" "}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono">
                        https://{config.project.domain}/.well-known/notifybuff-verify.txt
                      </code>
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadVerificationFile}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download .txt
                    </Button>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2.5 text-slate-100">
                    <code className="overflow-x-auto font-mono text-xs">
                      {config.verificationToken}
                    </code>
                    <CopyFieldBtn text={config.verificationToken} />
                  </div>
                </div>
              )}

              <Button onClick={() => void handleVerify()} disabled={verifying}>
                {verifying ? "Checking..." : "Verify Domain Now"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Service Worker & SDK (Tech-Stack Tailored) */}
      {(() => {
        const fwInstructions = getFrameworkInstructions(
          framework,
          appOrigin,
          config.project.publicProjectId
        );
        return (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Code2 className="h-4.5 w-4.5 text-indigo-600" aria-hidden="true" />
                    2. Service Worker &amp; Browser SDK ({getFrameworkLabel(framework)})
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {fwInstructions.swPathNote}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Tech Stack"
                    value={framework}
                    onChange={(e) =>
                      void handleFrameworkChange(e.target.value as IntegrationFramework)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900"
                  >
                    {INTEGRATION_FRAMEWORKS.map((fw) => (
                      <option key={fw.id} value={fw.id}>
                        {fw.name}
                      </option>
                    ))}
                  </select>
                  <a
                    href="/notifybuff-sw.js"
                    download="notifybuff-sw.js"
                    className={buttonClassName({ variant: "outline", size: "sm" })}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download notifybuff-sw.js
                  </a>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Tailored Step-by-Step Checklist */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-indigo-900">
                  {getFrameworkLabel(framework)} Setup Steps
                </p>
                <ol className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {fwInstructions.steps.map((stepText, idx) => (
                    <li key={stepText} className="flex items-start gap-2">
                      <span className="inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Project Public ID
                    </p>
                    <CopyFieldBtn text={config.project.publicProjectId} />
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-900">
                    {config.project.publicProjectId}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Public VAPID Key
                    </p>
                    {config.project.vapidPublicKey ? (
                      <CopyFieldBtn text={config.project.vapidPublicKey} />
                    ) : null}
                  </div>
                  <div className="truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-900">
                    {config.project.vapidPublicKey || "Generated on save"}
                  </div>
                </div>
              </div>

              {fwInstructions.installCommand ? (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      {fwInstructions.installCommandLabel}
                    </p>
                    <CopyFieldBtn text={fwInstructions.installCommand} />
                  </div>
                  <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100">
                    {fwInstructions.installCommand}
                  </pre>
                </div>
              ) : null}

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    {fwInstructions.codeTitle}
                  </p>
                  <CopyFieldBtn
                    text={fwInstructions.codeSnippet || scriptTag}
                    label="Copy Snippet"
                  />
                </div>
                <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
                  {fwInstructions.codeSnippet || scriptTag}
                </pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500">
                  Ready to verify HTTPS, service worker, and send a free test push?
                </p>
                <Link
                  href={`/dashboard/onboarding?projectId=${projectId}&step=4`}
                  className={buttonClassName({ variant: "primary", size: "sm" })}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Run Auto-Checker in Guided Setup
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      })()}

      <WidgetAndInstallCard
        projectId={projectId}
        publicProjectId={config.project.publicProjectId}
      />
    </div>
  );
}
