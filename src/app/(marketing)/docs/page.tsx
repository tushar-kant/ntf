import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "NotifyBuff integration guide, service worker origin rules, JavaScript SDK, and API reference.",
};

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <Badge variant="default" className="mb-4">
        Documentation
      </Badge>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Integrating NotifyBuff
      </h1>
      <p className="mt-3 text-base text-slate-600">
        Follow these architecture rules when connecting a website to NotifyBuff.
      </p>

      <div className="mt-10 space-y-6">
        <Card id="service-worker">
          <CardHeader>
            <CardTitle>1. Customer-Origin Service Worker</CardTitle>
            <CardDescription>
              Browsers require the push service worker to be served from your own origin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <p>
              Place <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">notifybuff-sw.js</code>{" "}
              at the root of your website deployment so it is accessible at{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
                https://your-site.com/notifybuff-sw.js
              </code>
              .
            </p>
            <p className="text-slate-600">
              Full downloadable templates for Next.js and plain HTML websites will be
              provided in the project setup screen (Milestone 3 &amp; 4).
            </p>
          </CardContent>
        </Card>

        <Card id="javascript-sdk">
          <CardHeader>
            <CardTitle>2. Explicit Opt-In Browser SDK</CardTitle>
            <CardDescription>
              Prompt visitors only in response to an explicit click or user action.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-slate-700">
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100">
              {`<script
  src="https://cdn.notifybuff.com/sdk.js"
  data-project-id="PUBLIC_PROJECT_ID"
  defer>
</script>`}
            </pre>
          </CardContent>
        </Card>

        <Card id="privacy">
          <CardHeader>
            <CardTitle>3. Privacy &amp; Honest Metrics</CardTitle>
            <CardDescription>
              Minimal data collection and transparent Web Push delivery reporting.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-700">
            <p>
              NotifyBuff stores only the push subscription endpoint, cryptographic keys
              (<code className="font-mono text-xs">p256dh</code> and{" "}
              <code className="font-mono text-xs">auth</code>), origin, and basic browser
              metadata. Visitors are never fingerprinted.
            </p>
            <p id="acceptable-use" className="text-slate-600">
              Accepted by a browser push service indicates the push endpoint received the
              request; final device display depends on the browser and OS settings.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
