"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Cpu,
  FileCode2,
  Globe,
  Layers,
  ShoppingBag,
} from "lucide-react";
import { buttonClassName } from "@/components/ui/button";

interface StackStep {
  title: string;
  detail: string;
}

interface TechStackFlow {
  id: string;
  name: string;
  time: string;
  guideHref: string;
  iconName: "wp" | "nextjs" | "react" | "vue" | "php" | "shopify" | "html";
  color: string;
  summary: string;
  needs: string[];
  steps: StackStep[];
  snippetLabel: string;
  snippet: string;
}

const STACK_FLOWS: TechStackFlow[] = [
  {
    id: "wordpress",
    name: "WordPress",
    time: "~1 min · No Code",
    guideHref: "/web-push-for-wordpress",
    iconName: "wp",
    color: "bg-blue-50 text-blue-600",
    summary: "Install our 1-file WordPress plugin. No FTP or manual code editing needed.",
    needs: ["WP Admin", "HTTPS", "Project ID"],
    steps: [
      {
        title: "Add & verify your site",
        detail: "Enter your WordPress URL in NotifyBuff and verify ownership.",
      },
      {
        title: "Activate the 1-file plugin",
        detail: "Download notifybuff-web-push.php, upload in WP Plugins, and paste your Project ID.",
      },
      {
        title: "Send a free test push",
        detail: "Run the Setup Checker and test your live opt-in bell with 0 credits.",
      },
    ],
    snippetLabel: "Optional manual script (if not using the plugin)",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "nextjs",
    name: "Next.js",
    time: "~2 min · App & Pages",
    guideHref: "/web-push-for-nextjs",
    iconName: "nextjs",
    color: "bg-slate-900 text-white",
    summary: "Drop the service worker in public/ and load sdk.js once in your root layout.",
    needs: ["public/notifybuff-sw.js", "app/layout.tsx", "HTTPS"],
    steps: [
      {
        title: "Add & verify your domain",
        detail: "Register your domain (or localhost:3000 in Sandbox) and verify.",
      },
      {
        title: "Add service worker & <Script>",
        detail: "Place notifybuff-sw.js in public/ and paste the <Script> tag in layout.tsx.",
      },
      {
        title: "Auto-check & test push",
        detail: "Click Run Setup Checker in Guided Setup and send a free test notification.",
      },
    ],
    snippetLabel: "app/layout.tsx",
    snippet: `import Script from "next/script";

<Script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  strategy="afterInteractive"
/>`,
  },
  {
    id: "react",
    name: "React / Vite",
    time: "~2 min · SPA",
    guideHref: "/web-push-api",
    iconName: "react",
    color: "bg-sky-50 text-sky-600",
    summary: "Place notifybuff-sw.js in public/ and add one script tag to index.html.",
    needs: ["public/notifybuff-sw.js", "index.html", "HTTPS"],
    steps: [
      {
        title: "Add & verify your domain",
        detail: "Create your project in NotifyBuff and complete domain verification.",
      },
      {
        title: "Add SW & index.html script",
        detail: "Save notifybuff-sw.js in public/ and paste the <script> tag before </body>.",
      },
      {
        title: "Verify & send test push",
        detail: "Run the Setup Checker to confirm everything is live and send a free test.",
      },
    ],
    snippetLabel: "index.html",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "vue",
    name: "Vue 3",
    time: "~2 min · Vue / Nuxt",
    guideHref: "/web-push-api",
    iconName: "vue",
    color: "bg-emerald-50 text-emerald-600",
    summary: "Serve notifybuff-sw.js from public/ and load the SDK in index.html or nuxt.config.",
    needs: ["public/notifybuff-sw.js", "index.html", "HTTPS"],
    steps: [
      {
        title: "Register & verify your app",
        detail: "Add your domain in NotifyBuff and verify via DNS TXT or hosted file.",
      },
      {
        title: "Place SW & embed SDK",
        detail: "Put notifybuff-sw.js in public/ and add the <script> tag to index.html.",
      },
      {
        title: "Check & test live",
        detail: "Run Guided Setup's Automatic Checker and send a free test push.",
      },
    ],
    snippetLabel: "index.html",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "php",
    name: "PHP / Laravel",
    time: "~2 min · Server App",
    guideHref: "/web-push-api",
    iconName: "php",
    color: "bg-indigo-50 text-indigo-600",
    summary: "Put notifybuff-sw.js in public/ (or htdocs/) and paste 1 script tag in your footer.",
    needs: ["public/notifybuff-sw.js", "Shared Footer", "HTTPS"],
    steps: [
      {
        title: "Add & verify your site",
        detail: "Enter your URL in NotifyBuff and verify via DNS TXT or verification file.",
      },
      {
        title: "Upload SW & footer script",
        detail: "Place notifybuff-sw.js in public/ and paste the script in app.blade.php or footer.php.",
      },
      {
        title: "Run checker & go live",
        detail: "Verify HTTPS, VAPID, and SW registration in 1 click and send a test push.",
      },
    ],
    snippetLabel: "app.blade.php or footer.php",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "shopify",
    name: "Shopify",
    time: "~3 min · Storefront",
    guideHref: "/web-push-for-shopify",
    iconName: "shopify",
    color: "bg-emerald-50 text-emerald-700",
    summary: "Paste the SDK script in theme.liquid and proxy /notifybuff-sw.js at your root.",
    needs: ["theme.liquid", "Root SW Proxy", "Custom Domain"],
    steps: [
      {
        title: "Connect store domain",
        detail: "Add your Shopify store domain in NotifyBuff and verify via DNS TXT.",
      },
      {
        title: "Update theme.liquid & proxy",
        detail: "Paste the <script> before </body> in theme.liquid and proxy /notifybuff-sw.js.",
      },
      {
        title: "Enable Welcome Push",
        detail: "Verify integration and turn on an automatic welcome offer for new subscribers.",
      },
    ],
    snippetLabel: "layout/theme.liquid",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "html",
    name: "Plain HTML / JS",
    time: "~2 min · Static Site",
    guideHref: "/web-push-api",
    iconName: "html",
    color: "bg-amber-50 text-amber-600",
    summary: "Works on any static host. Upload 1 service worker file and paste 1 script tag.",
    needs: ["Root notifybuff-sw.js", "index.html", "HTTPS"],
    steps: [
      {
        title: "Add & verify website",
        detail: "Register your site URL in NotifyBuff and verify domain ownership.",
      },
      {
        title: "Upload SW & paste tag",
        detail: "Put notifybuff-sw.js next to index.html and paste the <script> before </body>.",
      },
      {
        title: "Verify & send test push",
        detail: "Run the Setup Checker and confirm live browser push delivery for free.",
      },
    ],
    snippetLabel: "index.html",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
];

function StackIcon({ name }: { name: TechStackFlow["iconName"] }) {
  switch (name) {
    case "wp":
    case "php":
      return <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case "nextjs":
      return <Layers className="h-3.5 w-3.5" aria-hidden="true" />;
    case "react":
      return <Code2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case "vue":
      return <Cpu className="h-3.5 w-3.5" aria-hidden="true" />;
    case "shopify":
      return <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />;
    case "html":
    default:
      return <Globe className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export function TechStackStepper() {
  const [selectedId, setSelectedId] = useState<string>("wordpress");
  const [copied, setCopied] = useState(false);

  const active = STACK_FLOWS.find((s) => s.id === selectedId) ?? STACK_FLOWS[0];

  function handleCopy() {
    navigator.clipboard.writeText(active.snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Works With Your Stack
          </p>
          <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            Connect in 3 simple steps
          </h3>
        </div>
        <Link
          href="/resources"
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
        >
          All integration guides
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Clean Stack Tabs */}
      <div className="mt-5 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1.5">
        {STACK_FLOWS.map((stack) => {
          const isSelected = stack.id === active.id;
          return (
            <button
              key={stack.id}
              type="button"
              onClick={() => {
                setSelectedId(stack.id);
                setCopied(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isSelected
                  ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-md ${stack.color}`}
              >
                <StackIcon name={stack.iconName} />
              </span>
              <span>{stack.name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Stack Content */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Summary + 3 Clean Numbered Steps */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">{active.summary}</p>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {active.time}
            </span>
          </div>

          <ol className="space-y-3">
            {active.steps.map((s, idx) => (
              <li
                key={s.title}
                className="flex items-start gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{s.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {s.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Right: Requirements Chips + Copy Snippet + CTA */}
        <div className="lg:col-span-5 space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Required
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {active.needs.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-700">
                {active.snippetLabel}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
              {active.snippet}
            </pre>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href="/register"
              className={buttonClassName({ variant: "primary", size: "sm" })}
            >
              Start Guided Setup
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href={active.guideHref}
              className={buttonClassName({ variant: "outline", size: "sm" })}
            >
              Full {active.name} Guide
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
