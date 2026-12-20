import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  BookOpen,
  Compass,
  Sparkles,
  Wrench,
} from "lucide-react";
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
import {
  CAMPAIGN_TEMPLATES,
  ILLUSTRATIVE_BENCHMARKS,
  SEO_LANDING_PAGES,
  TROUBLESHOOTING_GUIDES,
} from "@/lib/seo-pages";

export const metadata: Metadata = {
  title: "Resources — Tech Stack Guides, Templates & Troubleshooting",
  description:
    "NotifyBuff step-by-step tech stack setup flows, campaign template library, troubleshooting guides, and honest Web Push benchmarks.",
  alternates: {
    canonical: "/resources",
  },
};

export default function ResourcesPage() {
  return (
    <div className="bg-white">
      {/* Clean Hero Header */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-indigo-50/50 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <Badge variant="default" className="mb-3">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Resource Hub
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Guides, Templates &amp; Troubleshooting
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Step-by-step Web Push setup by tech stack, ready-to-use campaign copy templates, common error fixes, and honest benchmarks.
          </p>

          {/* Quick Jump Pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { href: "#stacks", label: "Tech-Stack Setup" },
              { href: "#guides", label: "Use-Case Guides" },
              { href: "#templates", label: "Campaign Templates" },
              { href: "#troubleshooting", label: "Troubleshooting" },
              { href: "#benchmarks", label: "Benchmarks" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {/* Interactive Tech-Stack Step-by-Step Setup */}
        <section id="stacks" className="scroll-mt-20">
          <TechStackStepper />
        </section>

        {/* Integration Tutorials & Comparisons */}
        <section id="guides" className="scroll-mt-20 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Integration Tutorials &amp; Use-Case Guides
              </h2>
              <p className="text-xs text-slate-500">
                Deep-dive guides for frameworks, storefronts, blogs, and API teams.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SEO_LANDING_PAGES.map((page) => (
              <Link
                key={page.slug}
                href={`/${page.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm"
              >
                <div>
                  <Badge variant="neutral" className="w-fit">
                    {page.badge}
                  </Badge>
                  <h3 className="mt-3 text-sm font-bold leading-snug text-slate-900 group-hover:text-indigo-700">
                    {page.title}
                  </h3>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                  Read guide
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Campaign Template Library */}
        <section id="templates" className="scroll-mt-20 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Campaign Template Library
              </h2>
              <p className="text-xs text-slate-500">
                Proven push notification copy ready to paste into Campaign Studio.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CAMPAIGN_TEMPLATES.map((tpl) => (
              <Card
                key={tpl.name}
                className="flex flex-col justify-between transition-all hover:border-indigo-200 hover:shadow-xs"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm font-bold">{tpl.name}</CardTitle>
                    <Badge variant="default">{tpl.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                    <div className="flex items-start gap-2.5">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">{tpl.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          {tpl.body}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Troubleshooting Guides */}
        <section id="troubleshooting" className="scroll-mt-20 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Troubleshooting Guides
              </h2>
              <p className="text-xs text-slate-500">
                Quick plain-English fixes for common Web Push and service worker issues.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {TROUBLESHOOTING_GUIDES.map((item) => (
              <Card key={item.issue} className="border-slate-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-slate-900">
                    {item.issue}
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Cause:</span> {item.cause}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-lg bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                    <span className="font-semibold text-emerald-800">Fix:</span> {item.fix}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Illustrative Benchmarks */}
        <section id="benchmarks" className="scroll-mt-20 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Illustrative Benchmarks by Use Case
              </h2>
              <p className="text-xs text-slate-500">
                Sample planning ranges; actual CTR depends on opt-in context and message relevance.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {ILLUSTRATIVE_BENCHMARKS.map((b) => (
              <Card key={b.vertical}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">{b.vertical}</CardTitle>
                  <CardDescription className="text-sm font-bold text-indigo-700">
                    {b.metric}
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-slate-600">
                  {b.note}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Clean Bottom CTA */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-slate-50 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Ready to test Web Push on your own site?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Start free with 500 monthly credits, no-code opt-in bell, and our Guided Setup Wizard.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/register"
              className={buttonClassName({ variant: "primary", size: "md" })}
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pricing"
              className={buttonClassName({ variant: "outline", size: "md" })}
            >
              See Pricing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
