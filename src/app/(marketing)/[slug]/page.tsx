import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Code2,
  HelpCircle,
} from "lucide-react";
import { CopySnippetButton } from "@/components/marketing/copy-snippet-button";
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

  const relatedPages = SEO_LANDING_PAGES.filter((p) => p.slug !== page.slug).slice(0, 4);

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
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Light-Indigo Hero Band */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-indigo-50/50 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-5 flex items-center gap-1.5 text-xs text-slate-500" aria-label="Breadcrumb">
            <Link href="/resources" className="font-medium hover:text-indigo-700">
              Resources
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="font-semibold text-slate-900">{page.badge}</span>
          </nav>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Badge variant="default" className="mb-3">
                {page.badge}
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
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
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  All Guides &amp; Templates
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
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        {/* Implementation Steps + Copy-Ready Code */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>How to Implement</CardTitle>
              <CardDescription>
                Step-by-step setup with explicit opt-in and customer-origin service worker.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {page.steps.map((step, idx) => (
                <div
                  key={step.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {step.title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {step.detail}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Code2 className="h-4.5 w-4.5 text-indigo-600" aria-hidden="true" />
                    {page.codeTitle}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Replace <code className="font-mono text-xs">nb_your_project_id</code> with your project ID after signup.
                  </CardDescription>
                </div>
                <CopySnippetButton text={page.codeSnippet} />
              </div>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                <code>{page.codeSnippet}</code>
              </pre>
            </CardContent>
          </Card>
        </div>

        {/* Optional Comparison Table */}
        {page.comparisonRows && (
          <Card>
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
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                      <th className="pb-2.5 pr-4 font-semibold">Dimension</th>
                      <th className="pb-2.5 pr-4 font-semibold text-indigo-700">Web Push</th>
                      <th className="pb-2.5 font-semibold">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {page.comparisonRows.map((row) => (
                      <tr key={row.dimension} className="hover:bg-slate-50/70">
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
        <Card className="border-amber-200 bg-amber-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-amber-950">
              <AlertTriangle className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
              Limitations &amp; Browser Rules to Know
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-amber-950">
              {page.limitations.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* FAQs */}
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <HelpCircle className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {page.faqs.map((faq) => (
              <Card key={faq.question}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">{faq.question}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-slate-600">
                  {faq.answer}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Related Guides */}
        <div className="space-y-4 border-t border-slate-200 pt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">More Guides</h2>
            <Link
              href="/resources"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              View all guides
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {relatedPages.map((rel) => (
              <Link
                key={rel.slug}
                href={`/${rel.slug}`}
                className="group rounded-xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-xs"
              >
                <Badge variant="neutral">{rel.badge}</Badge>
                <p className="mt-2 text-xs font-bold leading-snug text-slate-900 group-hover:text-indigo-700">
                  {rel.title}
                </p>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-slate-50 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Ready to try NotifyBuff on your website?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Get 500 free monthly credits, Guided Setup, and automatic test-push verification.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/register"
              className={buttonClassName({ variant: "primary", size: "md" })}
            >
              Create Free Account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pricing"
              className={buttonClassName({ variant: "outline", size: "md" })}
            >
              View Pricing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
