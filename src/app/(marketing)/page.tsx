import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Clock,
  Code2,
  Globe,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { HeroMobilePreview } from "@/components/marketing/hero-mobile-preview";
import { TechStackStepper } from "@/components/marketing/tech-stack-stepper";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const easyFlowSteps = [
  {
    step: "01",
    time: "~30 sec",
    title: "Connect your website",
    description:
      "Enter your site URL—NotifyBuff auto-detects HTTPS and creates encrypted VAPID keys automatically.",
    icon: Globe,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    step: "02",
    time: "~1 min",
    title: "1-Click Install (No Code)",
    description:
      "Download our 1-file WordPress plugin or paste 1 script tag. Enable the floating bell or banner prompt with zero JavaScript.",
    icon: Code2,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    step: "03",
    time: "Instant",
    title: "Send, automate & track",
    description:
      "Preview on desktop & mobile, launch or schedule campaigns, and auto-trigger welcome pushes.",
    icon: Zap,
    color: "bg-violet-50 text-violet-600",
  },
];

const userBenefits = [
  {
    title: "1-Click Opt-In (No Email Form)",
    description:
      "Visitors subscribe in a single browser tap—no typing email addresses or double opt-in friction.",
    icon: MousePointerClick,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    title: "Bring Visitors Back Instantly",
    description:
      "Deliver time-sensitive offers, restock alerts, and new posts directly to desktop and mobile browsers.",
    icon: BellRing,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Full-Funnel Push & Bell Analytics",
    description:
      "Track opt-in bell impressions, accept/reject rates, shown notifications, clicks, and cleared events in real time.",
    icon: BarChart3,
    color: "bg-violet-50 text-violet-600",
  },
  {
    title: "Start Free, Pay As You Need",
    description:
      "No extra subscription load or monthly lock-in. Use 500 free monthly credits and top up non-expiring packs only when needed.",
    icon: ShieldCheck,
    color: "bg-amber-50 text-amber-600",
  },
];

export default function HomePage() {
  return (
    <div className="bg-white">
      {/* Modern Hero + Mobile Push Preview */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(139,92,246,0.06),_transparent_50%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <Badge variant="default" className="mb-4 shadow-2xs">
                <Sparkles className="h-3.5 w-3.5" />
                Start Free • Pay As You Need • No Monthly Subscription
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[54px] lg:leading-[1.06]">
                Turn one-time visitors into{" "}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 bg-clip-text text-transparent">
                  repeat customers
                </span>{" "}
                with Web Push.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Connect your website in minutes, collect subscribers with a smart
                notification bell, and pay only as you need—with{" "}
                <strong className="font-semibold text-slate-900">
                  no extra subscription load
                </strong>
                .
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className={buttonClassName({ variant: "primary", size: "lg" })}
                >
                  Start Free (500 Credits/Mo)
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/pricing"
                  className={buttonClassName({ variant: "outline", size: "lg" })}
                >
                  <Wallet className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  View Pricing &amp; Packs
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  No monthly subscription load
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  1-Click WordPress &amp; Next.js ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Pay as you need from ₹49 (never expire)
                </span>
              </div>
            </div>

            {/* Right: Animated Mobile Phone Mockup */}
            <div className="lg:col-span-5">
              <HeroMobilePreview />
            </div>
          </div>

          {/* Sleek Key Metrics Bar */}
          <div className="mt-14 grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 backdrop-blur-xs sm:grid-cols-4 sm:gap-4 sm:p-5">
            {[
              { value: "< 3 min", label: "Guided Setup Time" },
              { value: "500 / mo", label: "Free Credits Forever" },
              { value: "₹49", label: "Starter Pack (450 cr)" },
              { value: "0 Credits", label: "Charged on Failed Sends" },
            ].map((stat) => (
              <div key={stat.label} className="text-center sm:px-2">
                <p className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Easy 3-Step Flow */}
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="neutral" className="mb-3">
              <Clock className="h-3.5 w-3.5 text-indigo-600" />
              Easy Flow to Connect &amp; Run
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Go live in 3 simple steps
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Built for beginners and developers alike—our Guided Setup checks your
              domain, service worker, and test push automatically.
            </p>
          </div>

          <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Desktop connecting flow line behind cards */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-11 right-16 left-16 hidden border-t-2 border-dashed border-indigo-200 md:block"
            />

            {easyFlowSteps.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="relative">
                  <Card className="relative z-10 h-full transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <Badge variant="neutral">{item.time}</Badge>
                      </div>
                      <CardTitle className="mt-3 text-lg">
                        {item.step}. {item.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription className="text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </CardDescription>
                    </CardContent>
                  </Card>

                  {/* Arrow connector pill between cards on desktop */}
                  {idx < easyFlowSteps.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-8 -right-5 z-20 hidden h-8 w-8 items-center justify-center rounded-full border border-indigo-200 bg-white text-indigo-600 shadow-sm md:inline-flex"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Visual End-to-End Push Flow Graphic */}
          <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6">
            <p className="mb-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
              How Every Notification Flows End-to-End
            </p>
            <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
              {[
                { label: "Visitor Lands", sub: "Your Website", icon: Globe, bg: "bg-white border-slate-200 text-slate-700" },
                { label: "1-Click Opt-In", sub: "No-Code Bell", icon: BellRing, bg: "bg-indigo-50 border-indigo-200 text-indigo-700" },
                { label: "Studio / Auto", sub: "Target & Schedule", icon: Zap, bg: "bg-violet-50 border-violet-200 text-violet-700" },
                { label: "Push Accepted", sub: "1 Credit Charged", icon: CheckCircle2, bg: "bg-emerald-50 border-emerald-200 text-emerald-700" },
                { label: "Click Tracked", sub: "Live CTR & ROI", icon: MousePointerClick, bg: "bg-amber-50 border-amber-200 text-amber-700" },
              ].map((node, idx, arr) => {
                const NodeIcon = node.icon;
                return (
                  <div key={node.label} className="flex items-center gap-3">
                    <div
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-2xs ${node.bg}`}
                    >
                      <NodeIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-bold leading-tight">{node.label}</p>
                        <p className="text-[10px] opacity-80">{node.sub}</p>
                      </div>
                    </div>
                    {idx < arr.length - 1 ? (
                      <ArrowRight
                        className="hidden h-4 w-4 shrink-0 text-indigo-400 md:block"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Supported Tech Stacks — Interactive Step-by-Step Flow */}
      <section className="border-b border-slate-200 bg-slate-50/70 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <TechStackStepper />
        </div>
      </section>

      {/* How It Helps Users */}
      <section id="features" className="scroll-mt-16 border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Why websites switch to NotifyBuff
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Higher opt-in rates than email forms, faster delivery, and honest
              reporting without bloated scripts.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {userBenefits.map((b) => {
              const Icon = b.icon;
              return (
                <Card
                  key={b.title}
                  className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <CardHeader className="flex flex-row items-start gap-4">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${b.color}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <CardTitle className="text-base">{b.title}</CardTitle>
                      <CardDescription className="mt-1 text-sm text-slate-600">
                        {b.description}
                      </CardDescription>
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Price-Effective Credit Model */}
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 text-white shadow-xl sm:p-12">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Badge variant="default" className="mb-3 bg-indigo-500/20 text-indigo-200 border-indigo-400/30">
                  <Wallet className="h-3.5 w-3.5" />
                  Start Free • Pay As You Need
                </Badge>
                <h2 className="text-3xl font-bold tracking-tight text-white">
                  No extra subscription load. Pay only for what you send.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Start free with <strong>500 monthly credits</strong>—zero forced
                  monthly plans or unused subscriber fees. Top up non-expiring packs
                  only when you need them, starting at{" "}
                  <strong>₹49 for 450 credits</strong>, with automatic refunds on
                  expired or failed deliveries.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/register"
                    className={buttonClassName({ variant: "primary", size: "lg" })}
                  >
                    Claim 500 Free Credits
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    See All Credit Packs
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                {[
                  { label: "Free Monthly", val: "500 Credits", sub: "Renews 1st UTC" },
                  { label: "Starter Pack", val: "₹49", sub: "450 credits • No expiry" },
                  { label: "Creator Pack", val: "₹249", sub: "2,600 credits • Popular" },
                  { label: "Growth Pack", val: "₹999", sub: "11,500 credits • Scale" },
                ].map((box) => (
                  <div
                    key={box.label}
                    className="rounded-xl border border-white/10 bg-white/5 p-4"
                  >
                    <p className="text-xs font-medium text-indigo-300">{box.label}</p>
                    <p className="mt-1 text-xl font-extrabold text-white">{box.val}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{box.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
