import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Code2,
  Coins,
  Globe,
  Lock,
  Monitor,
  Send,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const workflowSteps = [
  {
    step: "01",
    title: "Verify your domain",
    description:
      "Confirm ownership with a DNS TXT record or verification file. Each project gets its own encrypted VAPID key pair.",
    icon: Globe,
  },
  {
    step: "02",
    title: "Drop in the SDK",
    description:
      "Serve notifybuff-sw.js from your origin and trigger NotifyBuff.subscribe() from your own opt-in button.",
    icon: Code2,
  },
  {
    step: "03",
    title: "Send & measure",
    description:
      "Queue campaigns with live preview, automatic 404/410 cleanup, click tracking, and accepted-delivery billing.",
    icon: Send,
  },
];

const capabilities = [
  {
    title: "Universal Credit Wallet",
    description:
      "500 free credits renewed every month on the 1st, plus non-expiring INR credit packs starting at ₹49.",
    icon: Coins,
  },
  {
    title: "Strict Tenant Isolation",
    description:
      "Every website project, subscriber list, and campaign is scoped server-side with hashed secrets and encrypted VAPID keys.",
    icon: Lock,
  },
  {
    title: "Truthful Delivery Analytics",
    description:
      "Track targeted, attempted, accepted, expired, and click-through metrics backed directly by database records.",
    icon: BarChart3,
  },
  {
    title: "Explicit Opt-In & Anti-Abuse",
    description:
      "Built for permission-first Web Push with rate limits, instant unsubscribe, and abuse reporting.",
    icon: ShieldCheck,
  },
];

const channelPills = [
  { label: "Web Push", bg: "bg-indigo-600 text-white", icon: BellRing },
  { label: "Desktop Browsers", bg: "bg-sky-500 text-white", icon: Monitor },
  { label: "Mobile Web", bg: "bg-emerald-500 text-white", icon: Smartphone },
  { label: "Verified Domains", bg: "bg-slate-800 text-white", icon: Globe },
  { label: "Browser SDK", bg: "bg-violet-600 text-white", icon: Code2 },
];

export default function HomePage() {
  return (
    <div className="bg-white">
      {/* Split Hero (Light Theme) */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 pt-16 pb-10 sm:px-6 sm:pt-24 lg:px-8">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            {/* Left: Large Headline + Inline Web Push Channel Icons */}
            <div className="lg:col-span-7">
              <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Send real-time web push updates to your visitors{" "}
                <span className="mt-2 inline-flex flex-wrap items-center gap-1.5 align-middle">
                  {channelPills.map((ch) => {
                    const Icon = ch.icon;
                    return (
                      <span
                        key={ch.label}
                        title={ch.label}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-sm ${ch.bg}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    );
                  })}
                </span>
              </h1>
            </div>

            {/* Right: Concise Description + Dual CTAs */}
            <div className="lg:col-span-5 lg:pb-1">
              <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
                Verify your domain, add our lightweight SDK and service worker, and
                deliver browser push notifications from one credit wallet.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className={buttonClassName({ variant: "secondary", size: "lg" })}
                >
                  Get Started
                </Link>
                <Link
                  href="/docs"
                  className={buttonClassName({ variant: "outline", size: "lg" })}
                >
                  Visit Docs
                </Link>
              </div>
            </div>
          </div>

          {/* Light-Theme Globe & Delivery Arc Visual */}
          <div className="relative mt-14 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white px-4 pt-10 pb-8 sm:px-10">
            {/* Floating Left Payload Card */}
            <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center justify-between gap-6 sm:flex-row">
              <div className="w-full max-w-xs rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
                    WEBSITE · VERIFIED
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    nb_5bdf6de8
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-slate-900">
                  New update is live
                </p>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  NotifyBuff.subscribe() → VAPID
                </p>
              </div>

              {/* Center Delivery Arc */}
              <div className="hidden flex-1 items-center justify-center sm:flex">
                <svg
                  viewBox="0 0 260 80"
                  className="h-16 w-full max-w-[260px]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="nbArc" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#2563eb" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 10 65 Q 130 -10 250 65"
                    fill="none"
                    stroke="url(#nbArc)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="10" cy="65" r="4" fill="#6366f1" />
                  <circle cx="250" cy="65" r="4" fill="#2563eb" />
                </svg>
              </div>

              {/* Floating Right Delivery Card */}
              <div className="w-full max-w-xs rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                    SUBSCRIBER · ACCEPTED
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-sm font-semibold text-slate-900">
                  HTTP 201 · 1 credit
                </p>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  Click tracked → destination opened
                </p>
              </div>
            </div>

            {/* Subtle Dotted Globe Horizon */}
            <div className="pointer-events-none mt-6 flex justify-center" aria-hidden="true">
              <div className="h-24 w-full max-w-2xl rounded-t-full border-t border-slate-200/80 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:14px_14px] opacity-60" />
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            From domain setup to live push in minutes
          </h2>
          <p className="mt-2.5 text-base text-slate-600">
            Standard Web Push architecture with zero hidden scripts or dark patterns.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {workflowSteps.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="border-slate-200 bg-white">
                <CardHeader>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {item.step}
                    </span>
                  </div>
                  <CardTitle>{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="leading-relaxed">
                    {item.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="border-t border-slate-200 bg-slate-50/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Built for reliability and transparent billing
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <Card key={cap.title} className="border-slate-200 bg-white">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <CardTitle>{cap.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="leading-relaxed">
                      {cap.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Ready to connect your website?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Start with 500 free credits renewed every month. Top up anytime from ₹49.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/pricing"
              className={buttonClassName({ variant: "outline", size: "lg" })}
            >
              View credit packs
            </Link>
            <Link
              href="/register"
              className={buttonClassName({ variant: "primary", size: "lg" })}
            >
              Create free account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
