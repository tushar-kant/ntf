import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Wrench } from "lucide-react";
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
  title: "Resources — Tutorials, Campaign Templates & Troubleshooting",
  description:
    "NotifyBuff integration tutorials, campaign template library, troubleshooting guides, and honest Web Push benchmarks.",
  alternates: {
    canonical: "/resources",
  },
};

export default function ResourcesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
      <div>
        <Badge variant="default" className="mb-3">
          <BookOpen className="h-3.5 w-3.5" />
          Resource Hub
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Guides, Templates &amp; Troubleshooting
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          Practical Web Push tutorials, ready-to-use campaign copy templates, common error fixes, and honest benchmarks.
        </p>
      </div>

      {/* Integration Tutorials & Comparisons */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Integration Tutorials &amp; Use-Case Guides
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEO_LANDING_PAGES.map((page) => (
            <Card key={page.slug} className="flex flex-col justify-between">
              <CardHeader>
                <Badge variant="neutral" className="w-fit">
                  {page.badge}
                </Badge>
                <CardTitle className="mt-2 text-base">{page.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/${page.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                >
                  Read guide
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Campaign Template Library */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Campaign Template Library
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CAMPAIGN_TEMPLATES.map((tpl) => (
            <Card key={tpl.name}>
              <CardHeader>
                <Badge variant="default" className="w-fit">
                  {tpl.category}
                </Badge>
                <CardTitle className="mt-2 text-base">{tpl.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="font-semibold text-slate-900">{tpl.title}</p>
                <p className="text-slate-600">{tpl.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Troubleshooting Guides */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Wrench className="h-5 w-5 text-indigo-600" />
          Troubleshooting Guides
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {TROUBLESHOOTING_GUIDES.map((item) => (
            <Card key={item.issue}>
              <CardHeader>
                <CardTitle className="text-base">{item.issue}</CardTitle>
                <CardDescription>
                  <strong>Cause:</strong> {item.cause}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-slate-700">
                <strong>Fix:</strong> {item.fix}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Illustrative Benchmarks */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Illustrative Benchmarks by Use Case
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Sample ranges for planning only; actual CTR depends on audience opt-in context and message relevance.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ILLUSTRATIVE_BENCHMARKS.map((b) => (
            <Card key={b.vertical}>
              <CardHeader>
                <CardTitle className="text-base">{b.vertical}</CardTitle>
                <CardDescription className="font-semibold text-indigo-700">
                  {b.metric}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                {b.note}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Want to test Web Push on your own site?
          </h3>
          <p className="text-sm text-slate-600">
            Create a free account with 500 monthly credits and a guided 6-step setup wizard.
          </p>
        </div>
        <Link
          href="/register"
          className={buttonClassName({ variant: "primary", size: "md" })}
        >
          Get Started Free
        </Link>
      </div>
    </div>
  );
}
