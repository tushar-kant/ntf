import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { LivePushPreview } from "@/components/marketing/live-push-preview";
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
  SEO_LANDING_PAGES,
  getSeoPageBySlug,
} from "@/lib/seo-pages";

export function generateStaticParams() {
  return SEO_LANDING_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const page = getSeoPageBySlug(slug);
  if (!page) {
    return { title: "Not Found" };
  }

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: {
      canonical: `/${page.slug}`,
    },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      type: "article",
    },
  };
}

export default async function SeoUseCaseLandingPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const page = getSeoPageBySlug(slug);
  if (!page) {
    notFound();
  }

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Hero */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <Badge variant="default" className="mb-3">
            {page.badge}
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {page.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            {page.heroSubtitle}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/register"
              className={buttonClassName({ variant: "primary", size: "lg" })}
            >
              Start Free (500 Credits/Mo)
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/resources"
              className={buttonClassName({ variant: "outline", size: "lg" })}
            >
              Browse Templates &amp; Guides
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <LivePushPreview
            defaultSiteName={page.previewDefaults.siteName}
            defaultTitle={page.previewDefaults.title}
            defaultBody={page.previewDefaults.body}
          />
        </div>
      </div>

      {/* Implementation Steps + Code */}
      <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>How to Implement</CardTitle>
            <CardDescription>
              Step-by-step setup with explicit opt-in and customer-origin service worker.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {page.steps.map((step, idx) => (
              <div key={step.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                  {idx + 1}
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {step.title}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">{step.detail}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>{page.codeTitle}</CardTitle>
            <CardDescription>
              Replace <code>nb_your_project_id</code> with your project ID after signup.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
              <code>{page.codeSnippet}</code>
            </pre>
          </CardContent>
        </Card>
      </div>

      {/* Optional Comparison Table */}
      {page.comparisonRows && (
        <Card className="mt-10">
          <CardHeader>
            <CardTitle>Honest Channel Comparison</CardTitle>
            <CardDescription>
              Side-by-side differences so you pick the right tool for each message.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2 font-semibold">Dimension</th>
                    <th className="pb-2 font-semibold">Web Push</th>
                    <th className="pb-2 font-semibold">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {page.comparisonRows.map((row) => (
                    <tr key={row.dimension}>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {row.dimension}
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{row.webPush}</td>
                      <td className="py-3 text-slate-600">{row.alternative}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Honest Limitations */}
      <Card className="mt-10 border-amber-200 bg-amber-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-950">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Limitations &amp; Browser Rules to Know
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-amber-950">
            {page.limitations.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* FAQs */}
      <div className="mt-12 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Frequently Asked Questions
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {page.faqs.map((faq) => (
            <Card key={faq.question}>
              <CardHeader>
                <CardTitle className="text-base">{faq.question}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                {faq.answer}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="mt-14 rounded-2xl bg-slate-900 p-8 text-center text-white">
        <h2 className="text-2xl font-bold">
          Ready to launch Web Push on your site?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
          Start with 500 free monthly credits and a guided 6-step setup wizard. Pay only for accepted deliveries.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/register"
            className={buttonClassName({ variant: "primary", size: "lg" })}
          >
            Create Free Account
          </Link>
          <Link
            href="/demo"
            className="inline-flex items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Try Live Demo
          </Link>
        </div>
      </div>
    </div>
  );
}
