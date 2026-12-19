import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Globe,
  Lock,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const steps = [
  {
    step: "01",
    title: "Add & verify your website",
    description:
      "Register your domain and prove ownership via DNS TXT record or a verification file before sending.",
    icon: Globe,
  },
  {
    step: "02",
    title: "Install the service worker & SDK",
    description:
      "Host notifybuff-sw.js on your own origin and trigger NotifyBuff.subscribe() from your own opt-in button.",
    icon: Code2,
  },
  {
    step: "03",
    title: "Send updates & track outcomes",
    description:
      "Compose campaigns, deliver via the Web Push Protocol with VAPID, and review honest acceptance and click metrics.",
    icon: Send,
  },
];

const pillars = [
  {
    title: "Explicit visitor opt-in",
    description:
      "No auto-prompting on page load. Visitors subscribe only after an intentional user gesture.",
    icon: CheckCircle2,
  },
  {
    title: "Customer-origin service worker",
    description:
      "Respects browser origin and scope rules with clear setup guides for Next.js and static HTML.",
    icon: ShieldCheck,
  },
  {
    title: "Strict tenant isolation",
    description:
      "Every project has its own public ID, encrypted VAPID private key, and server-side ownership checks.",
    icon: Lock,
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <Badge variant="default" className="mb-5">
              Multi-tenant Web Push SaaS
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Connect your website. Build your audience. Send updates.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              NotifyBuff helps websites collect explicit browser push subscriptions and
              deliver timely notifications through the standard Web Push Protocol—without
              bloated scripts or dark patterns.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className={buttonClassName({ variant: "primary", size: "lg" })}
              >
                Start for free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/docs"
                className={buttonClassName({ variant: "outline", size: "lg" })}
              >
                Read the docs
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Free tier includes 1 website, 1,000 active subscribers, and 10,000 monthly
              notifications.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Built for real websites and predictable delivery
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Three straightforward steps from domain verification to your first live
            notification.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="bg-white">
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

      {/* Trust & architecture */}
      <section className="border-t border-slate-200 bg-slate-50/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex gap-3.5">
                  <div className="mt-0.5 shrink-0 text-indigo-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
