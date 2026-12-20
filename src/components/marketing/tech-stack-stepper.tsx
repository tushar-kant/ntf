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
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";

interface StackStep {
  step: string;
  title: string;
  detail: string;
}

interface TechStackFlow {
  id: string;
  name: string;
  badge: string;
  time: string;
  difficulty: string;
  guideHref: string;
  iconName: "wp" | "nextjs" | "react" | "vue" | "php" | "shopify" | "html";
  color: string;
  summary: string;
  whatYouNeed: string[];
  steps: StackStep[];
  snippetTitle: string;
  snippet: string;
}

const STACK_FLOWS: TechStackFlow[] = [
  {
    id: "wordpress",
    name: "WordPress",
    badge: "No-Code Plugin",
    time: "~1 min",
    difficulty: "Beginner Friendly",
    guideHref: "/web-push-for-wordpress",
    iconName: "wp",
    color: "bg-blue-50 text-blue-600",
    summary:
      "Install our single-file PHP plugin from your WordPress Admin. It serves the service worker and loads your opt-in bell automatically.",
    whatYouNeed: [
      "WordPress Admin access (Plugins -> Add New)",
      "Your NotifyBuff Public Project ID (nb_...)",
      "HTTPS enabled on your domain",
    ],
    steps: [
      {
        step: "01",
        title: "Add & Verify Website",
        detail: "Enter your WordPress URL in NotifyBuff and verify ownership via DNS TXT or 1-click file.",
      },
      {
        step: "02",
        title: "Download 1-File Plugin",
        detail: "Download notifybuff-web-push.php directly from Guided Setup or Websites -> Setup.",
      },
      {
        step: "03",
        title: "Upload & Activate in WP",
        detail: "Upload to Plugins -> Add New -> Upload Plugin, activate it, and paste your Project ID.",
      },
      {
        step: "04",
        title: "Auto-Check & Test Push",
        detail: "Click Run Automatic Setup Checker, enable the floating bell, and send a free test push.",
      },
    ],
    snippetTitle: "WordPress Plugin Setup (No Code Required)",
    snippet: `1. Dashboard -> Guided Setup -> Select "WordPress"
2. Click "Download notifybuff-web-push.php"
3. WP Admin -> Plugins -> Add New -> Upload & Activate
4. Settings -> NotifyBuff -> Paste Project ID (nb_...)`,
  },
  {
    id: "nextjs",
    name: "Next.js",
    badge: "App & Pages Router",
    time: "~2 min",
    difficulty: "Developer",
    guideHref: "/web-push-for-nextjs",
    iconName: "nextjs",
    color: "bg-slate-900 text-white",
    summary:
      "Place notifybuff-sw.js in your public/ folder and load sdk.js once in your root layout using next/script.",
    whatYouNeed: [
      "public/notifybuff-sw.js at your site root",
      "<Script> tag in app/layout.tsx (or _app.tsx)",
      "Your Public Project ID (nb_...)",
    ],
    steps: [
      {
        step: "01",
        title: "Create & Verify Project",
        detail: "Add your domain (or localhost:3000 in Sandbox) and verify via DNS TXT or verification file.",
      },
      {
        step: "02",
        title: "Add Service Worker",
        detail: "Download notifybuff-sw.js into public/notifybuff-sw.js so it serves at /notifybuff-sw.js.",
      },
      {
        step: "03",
        title: "Load SDK in Root Layout",
        detail: "Paste the <Script src=\".../sdk.js\" data-project-id=\"nb_...\" /> inside app/layout.tsx.",
      },
      {
        step: "04",
        title: "Verify & Send Test Push",
        detail: "Run the Setup Checker to validate HTTPS, VAPID, and SW registration, then test for free.",
      },
    ],
    snippetTitle: "app/layout.tsx (Next.js App Router)",
    snippet: `import Script from "next/script";

// Inside RootLayout JSX:
<Script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  strategy="afterInteractive"
/>`,
  },
  {
    id: "react",
    name: "React / Vite",
    badge: "SPA / CRA",
    time: "~2 min",
    difficulty: "Developer",
    guideHref: "/web-push-api",
    iconName: "react",
    color: "bg-sky-50 text-sky-600",
    summary:
      "Drop notifybuff-sw.js in public/ so Vite/CRA copies it to dist/, then include the SDK script in index.html.",
    whatYouNeed: [
      "public/notifybuff-sw.js in your Vite/CRA project",
      "<script> tag inside index.html <head> or <body>",
      "Optional: window.NotifyBuff.subscribe() on custom buttons",
    ],
    steps: [
      {
        step: "01",
        title: "Add Site & Verify Domain",
        detail: "Register your React app domain in NotifyBuff and complete domain ownership verification.",
      },
      {
        step: "02",
        title: "Copy Service Worker",
        detail: "Save notifybuff-sw.js into public/notifybuff-sw.js so it is served from the root URL.",
      },
      {
        step: "03",
        title: "Add SDK to index.html",
        detail: "Paste the <script defer> snippet into index.html. The no-code bell mounts automatically.",
      },
      {
        step: "04",
        title: "Run Checker & Launch",
        detail: "Verify SW + SDK loading in Guided Setup and send your first test push with 0 credits.",
      },
    ],
    snippetTitle: "index.html (React / Vite)",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "vue",
    name: "Vue 3",
    badge: "Vue / Nuxt",
    time: "~2 min",
    difficulty: "Developer",
    guideHref: "/web-push-api",
    iconName: "vue",
    color: "bg-emerald-50 text-emerald-600",
    summary:
      "Serve notifybuff-sw.js from public/ and mount the NotifyBuff SDK globally in index.html or nuxt.config.",
    whatYouNeed: [
      "public/notifybuff-sw.js served at root",
      "SDK <script> in index.html (or Nuxt head config)",
      "Optional: NotifyBuff.setTags() for user segments",
    ],
    steps: [
      {
        step: "01",
        title: "Register Vue App Domain",
        detail: "Create your website in NotifyBuff and verify domain ownership via DNS or hosted file.",
      },
      {
        step: "02",
        title: "Place Service Worker",
        detail: "Put notifybuff-sw.js in your public/ directory so /notifybuff-sw.js returns HTTP 200.",
      },
      {
        step: "03",
        title: "Include SDK Script",
        detail: "Add the NotifyBuff <script> tag to index.html. Customize the opt-in bell in Widget Builder.",
      },
      {
        step: "04",
        title: "Verify & Test Push",
        detail: "Use Guided Setup's Automatic Checker to confirm everything works and send a test push.",
      },
    ],
    snippetTitle: "index.html (Vue 3 / Vite)",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "php",
    name: "PHP / Laravel",
    badge: "Server Rendered",
    time: "~2 min",
    difficulty: "Easy",
    guideHref: "/web-push-api",
    iconName: "php",
    color: "bg-indigo-50 text-indigo-600",
    summary:
      "Works with Laravel, CodeIgniter, or plain PHP. Put notifybuff-sw.js in public/ and add 1 script tag to your shared footer.",
    whatYouNeed: [
      "notifybuff-sw.js uploaded to your web root (public/)",
      "1 <script> tag in your shared layout or footer.php",
      "HTTPS enabled on your server",
    ],
    steps: [
      {
        step: "01",
        title: "Create & Verify Website",
        detail: "Add your PHP site URL in NotifyBuff and upload the verification token or add the DNS TXT record.",
      },
      {
        step: "02",
        title: "Upload Service Worker",
        detail: "Place notifybuff-sw.js inside your public/ (or htdocs/) folder at the domain root.",
      },
      {
        step: "03",
        title: "Paste Script in Layout",
        detail: "Add the NotifyBuff <script> tag before </body> in app.blade.php or footer.php.",
      },
      {
        step: "04",
        title: "Run Setup Checker",
        detail: "Click Verify Integration in NotifyBuff to confirm SW, HTTPS, and SDK, then test live.",
      },
    ],
    snippetTitle: "resources/views/layouts/app.blade.php (or footer.php)",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "shopify",
    name: "Shopify",
    badge: "Storefronts",
    time: "~3 min",
    difficulty: "Store Owner",
    guideHref: "/web-push-for-shopify",
    iconName: "shopify",
    color: "bg-emerald-50 text-emerald-700",
    summary:
      "Add the NotifyBuff script to theme.liquid and proxy /notifybuff-sw.js at your storefront root for native opt-in prompts.",
    whatYouNeed: [
      "Shopify Admin -> Online Store -> Themes -> Edit Code",
      "theme.liquid access to paste the SDK <script>",
      "Root proxy or app proxy for /notifybuff-sw.js",
    ],
    steps: [
      {
        step: "01",
        title: "Connect Store Domain",
        detail: "Add your custom Shopify store domain in NotifyBuff and verify ownership via DNS TXT.",
      },
      {
        step: "02",
        title: "Add SDK to theme.liquid",
        detail: "Open Online Store -> Themes -> Edit Code -> theme.liquid and paste the <script> before </body>.",
      },
      {
        step: "03",
        title: "Serve /notifybuff-sw.js",
        detail: "Configure your storefront proxy so /notifybuff-sw.js resolves at your root domain.",
      },
      {
        step: "04",
        title: "Verify & Launch Welcome Push",
        detail: "Run Automatic Setup Checker and enable a Welcome Push automation for new store subscribers.",
      },
    ],
    snippetTitle: "theme.liquid (Before </body>)",
    snippet: `<script
  src="https://your-notifybuff-url/sdk.js"
  data-project-id="nb_your_project_id"
  defer
></script>`,
  },
  {
    id: "html",
    name: "Plain HTML / JS",
    badge: "Any Static Site",
    time: "~2 min",
    difficulty: "Beginner Friendly",
    guideHref: "/web-push-api",
    iconName: "html",
    color: "bg-amber-50 text-amber-600",
    summary:
      "Works on any static host (Vercel, Netlify, Cloudflare Pages, cPanel). Upload 1 file and paste 1 script tag.",
    whatYouNeed: [
      "notifybuff-sw.js in your site's root directory",
      "1 <script> tag inside your HTML <head> or <body>",
      "HTTPS enabled (automatic on Vercel/Netlify/CF)",
    ],
    steps: [
      {
        step: "01",
        title: "Add Website & Verify",
        detail: "Enter your site URL in NotifyBuff and verify ownership via DNS TXT or hosted .txt file.",
      },
      {
        step: "02",
        title: "Upload notifybuff-sw.js",
        detail: "Download notifybuff-sw.js and place it in your root folder alongside index.html.",
      },
      {
        step: "03",
        title: "Paste 1 Script Tag",
        detail: "Add the NotifyBuff <script> tag to your HTML pages. No build step or npm install required.",
      },
      {
        step: "04",
        title: "Check & Send Test Push",
        detail: "Run Guided Setup's Automatic Checker, subscribe on your site, and send a free test push.",
      },
    ],
    snippetTitle: "index.html",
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
      return <FileCode2 className="h-4 w-4" aria-hidden="true" />;
    case "nextjs":
      return <Layers className="h-4 w-4" aria-hidden="true" />;
    case "react":
      return <Code2 className="h-4 w-4" aria-hidden="true" />;
    case "vue":
      return <Cpu className="h-4 w-4" aria-hidden="true" />;
    case "shopify":
      return <ShoppingBag className="h-4 w-4" aria-hidden="true" />;
    case "html":
    default:
      return <Globe className="h-4 w-4" aria-hidden="true" />;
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
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Step-by-Step Connection Flow by Tech Stack
          </p>
          <h3 className="mt-1 text-lg font-bold text-slate-900">
            Pick your stack to see exact setup steps
          </h3>
        </div>
        <Link
          href="/resources"
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
        >
          View all integration guides
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Stack Selector Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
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
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isSelected
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-white"
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-md ${
                  isSelected ? "bg-white/20 text-white" : stack.color
                }`}
              >
                <StackIcon name={stack.iconName} />
              </span>
              <span>{stack.name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Stack Flow Details */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 4-Step Flow */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">{active.badge}</Badge>
            <Badge variant="neutral">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {active.time}
            </Badge>
            <Badge variant="success">{active.difficulty}</Badge>
          </div>

          <p className="text-sm leading-relaxed text-slate-600">{active.summary}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {active.steps.map((s) => (
              <div
                key={s.step}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-[11px] font-bold text-white">
                    {s.step}
                  </span>
                  <p className="text-xs font-bold text-slate-900">{s.title}</p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {s.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: What You Need + Snippet + CTA */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                What you need for {active.name}
              </p>
              <ul className="mt-2 space-y-1.5">
                {active.whatYouNeed.map((req) => (
                  <li
                    key={req}
                    className="flex items-start gap-2 text-xs text-slate-600"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700">
                  {active.snippetTitle}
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
