import type { Metadata } from "next";
import Link from "next/link";
import { Coins } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CREDIT_PACKS, CREDIT_RATES, FREE_MONTHLY_CREDITS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "One universal credit wallet for Web Push, Email campaigns, and metered features. Includes free monthly credits plus pay-as-you-go INR credit packs.",
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <Badge variant="default" className="mb-4">
          Universal Credit Wallet
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          One wallet for everything you send
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Every account gets{" "}
          <span className="font-semibold text-slate-900">
            {FREE_MONTHLY_CREDITS.toLocaleString("en-IN")} free credits
          </span>{" "}
          renewed on the 1st of every month. Top up anytime with pay-as-you-go credit
          packs that never expire.
        </p>
      </div>

      {/* Credit Rates */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>1 Push Recipient</CardDescription>
            <CardTitle className="text-xl">{CREDIT_RATES.pushRecipient} credit</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Charged only per accepted push delivery
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>1 Managed Email Recipient</CardDescription>
            <CardTitle className="text-xl">{CREDIT_RATES.emailRecipient} credits</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Uses the same wallet balance
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>1 Push + Email Recipient</CardDescription>
            <CardTitle className="text-xl">
              {CREDIT_RATES.pushAndEmailRecipient} credits
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Combined multi-channel reach
          </CardContent>
        </Card>
      </div>

      {/* Credit Packs */}
      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {CREDIT_PACKS.map((pack) => (
          <Card
            key={pack.id}
            className={pack.popular ? "border-indigo-600 ring-1 ring-indigo-600" : ""}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{pack.name}</CardTitle>
                {pack.popular ? <Badge variant="default">Popular</Badge> : null}
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                ₹{pack.priceInr.toLocaleString("en-IN")}
              </div>
              <CardDescription className="flex items-center gap-1.5 text-indigo-700 font-medium">
                <Coins className="h-4 w-4" aria-hidden="true" />
                {pack.credits.toLocaleString("en-IN")} credits
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/register"
                className={buttonClassName({
                  variant: pack.popular ? "primary" : "outline",
                  size: "md",
                  className: "w-full",
                })}
              >
                Get started
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
