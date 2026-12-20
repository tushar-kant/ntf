"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Coins,
  CreditCard,
  History,
  Info,
  Lock,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface CreditPack {
  id: string;
  name: string;
  priceInr: number;
  credits: number;
  popular?: boolean;
}

interface LedgerEntry {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  feature: string;
  referenceId: string;
  description: string;
  createdAt: string;
}

interface WalletResponse {
  wallet: {
    freeCredits: number;
    paidCredits: number;
    totalCredits: number;
    lifetimeCreditsPurchased: number;
    lifetimeCreditsUsed: number;
    nextResetAt: string;
    recentLedger: LedgerEntry[];
  };
  packs: CreditPack[];
  rates: {
    pushRecipient: number;
    emailRecipient: number;
    pushAndEmailRecipient: number;
  };
  freeMonthlyAllowance: number;
}

function BillingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const returnOrderId = searchParams.get("orderId");

  const [data, setData] = useState<WalletResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [buyingPackId, setBuyingPackId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [estimatedPushes, setEstimatedPushes] = useState<number>(2500);
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "purchase" | "renewal" | "debit">("all");

  const loadWallet = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/billing/wallet");
      const json = (await res.json()) as {
        success: boolean;
        data?: WalletResponse;
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "Unable to load credit wallet.");
        return;
      }
      setError(null);
      setData(json.data);
    } catch {
      setError("Network error while loading wallet.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/billing/wallet")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        const parsed = json as {
          success: boolean;
          data?: WalletResponse;
          error?: { message?: string };
        };
        if (!ok || !parsed.success || !parsed.data) {
          setError(parsed.error?.message || "Unable to load credit wallet.");
          return;
        }
        setData(parsed.data);
      })
      .catch(() => {
        if (active) setError("Network error while loading wallet.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!returnOrderId) return;

    let cancelled = false;
    async function verifyOrder() {
      try {
        const res = await fetch("/api/billing/check-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: returnOrderId }),
        });
        const json = (await res.json()) as {
          success: boolean;
          data?: { status: string; creditsGranted: number; orderId: string };
          error?: { message?: string };
        };
        if (cancelled) return;

        if (!res.ok || !json.success || !json.data) {
          setError(json.error?.message || "Unable to verify payment status.");
          return;
        }

        if (json.data.status === "success") {
          setStatusMessage(
            `Payment verified for ${json.data.orderId}. ${json.data.creditsGranted.toLocaleString("en-IN")} credits added to your wallet.`
          );
          await loadWallet();
          router.refresh();
        } else if (json.data.status === "failed") {
          setError(`Payment failed for order ${json.data.orderId}.`);
        } else {
          setStatusMessage(
            `Order ${json.data.orderId} is still pending confirmation from the gateway.`
          );
        }
      } catch {
        if (!cancelled) {
          setError("Could not verify payment status.");
        }
      }
    }

    void verifyOrder();
    return () => {
      cancelled = true;
    };
  }, [returnOrderId, loadWallet, router]);

  async function handleBuyPack(packId: string) {
    setError(null);
    setBuyingPackId(packId);
    try {
      const res = await fetch("/api/billing/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { paymentUrl: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data?.paymentUrl) {
        setError(json.error?.message || "Could not initiate payment.");
        return;
      }
      window.location.assign(json.data.paymentUrl);
    } catch {
      setError("Network error while creating payment order.");
    } finally {
      setBuyingPackId(null);
    }
  }

  const freePct = data && data.freeMonthlyAllowance > 0
    ? Math.min(100, Math.round((data.wallet.freeCredits / data.freeMonthlyAllowance) * 100))
    : 0;

  const nextResetLabel = data?.wallet.nextResetAt
    ? new Date(data.wallet.nextResetAt).toLocaleDateString("en-IN", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "1st of next month";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Credits &amp; Billing
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Pay only for accepted push deliveries ({data?.rates.pushRecipient ?? 1} credit = 1 accepted push). No monthly lock-in.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={refreshing}
          onClick={() => void loadWallet()}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {statusMessage ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {loading || !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 w-32 rounded bg-slate-200" />
                  <div className="mt-4 h-8 w-24 rounded bg-slate-200" />
                  <div className="mt-3 h-3 w-44 rounded bg-slate-100" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="animate-pulse">
            <CardContent className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-40 rounded-xl bg-slate-100" />
              ))}
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          {/* Wallet Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50/60 via-white to-white">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="font-medium text-indigo-900">
                  Total Available Credits
                </CardDescription>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <Coins className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold tracking-tight text-slate-900">
                  {data.wallet.totalCredits.toLocaleString("en-IN")}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                    {data.wallet.freeCredits.toLocaleString("en-IN")} free
                  </span>
                  <span>+</span>
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                    {data.wallet.paidCredits.toLocaleString("en-IN")} purchased
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="font-medium text-slate-600">
                  Free Monthly Allowance
                </CardDescription>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-emerald-700">
                    {data.wallet.freeCredits.toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm font-medium text-slate-400">
                    / {data.freeMonthlyAllowance.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${freePct}%` }}
                  />
                </div>
                <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  Resets on {nextResetLabel}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="font-medium text-slate-600">
                  Purchased Credits
                </CardDescription>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">
                  {data.wallet.paidCredits.toLocaleString("en-IN")}
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Never expire across monthly resets
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Lifetime used: {data.wallet.lifetimeCreditsUsed.toLocaleString("en-IN")} credits
                </p>
              </CardContent>
            </Card>
          </div>

          {/* How Credits Work Strip */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 sm:grid-cols-3">
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <span className="font-semibold text-slate-800">Free credits used first</span>
                <p className="mt-0.5 text-slate-500">
                  Your {data.freeMonthlyAllowance.toLocaleString("en-IN")} monthly free credits are spent before purchased packs.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <div>
                <span className="font-semibold text-slate-800">Zero waste on failures</span>
                <p className="mt-0.5 text-slate-500">
                  Expired tokens, unsubscribed users, and failed pushes cost 0 credits.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <span className="font-semibold text-slate-800">Purchased credits never expire</span>
                <p className="mt-0.5 text-slate-500">
                  Top up anytime and keep your balance forever with no subscriptions.
                </p>
              </div>
            </div>
          </div>

          {/* Credit Packs (3 Clean Tiers) */}
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-4.5 w-4.5 text-indigo-600" aria-hidden="true" />
                    Top Up Credit Packs
                  </CardTitle>
                  <CardDescription className="mt-1">
                    One-time packs &middot; {data.rates.pushRecipient} credit per accepted web push notification
                  </CardDescription>
                </div>
                <Badge variant="success" className="w-fit">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Server-Verified UPI &amp; Cards
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Interactive Push Estimator */}
              {(() => {
                const extraNeeded = Math.max(0, estimatedPushes - data.freeMonthlyAllowance);
                const recommendedPack =
                  data.packs.find((p) => p.credits >= extraNeeded) ??
                  data.packs[data.packs.length - 1];
                return (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
                        <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                        Monthly Push Estimator:
                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-indigo-700 shadow-2xs">
                          {estimatedPushes.toLocaleString("en-IN")} pushes/mo
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {extraNeeded === 0 ? (
                          <span className="font-medium text-emerald-700">
                            Covered by your {data.freeMonthlyAllowance} free monthly credits!
                          </span>
                        ) : (
                          <>
                            Needs ~<strong>{extraNeeded.toLocaleString("en-IN")}</strong> extra credits &rarr;{" "}
                            <span className="font-semibold text-indigo-700">
                              {recommendedPack?.name}
                            </span>{" "}
                            fits best
                          </>
                        )}
                      </p>
                    </div>
                    <input
                      type="range"
                      min={500}
                      max={12000}
                      step={500}
                      value={estimatedPushes}
                      onChange={(e) => setEstimatedPushes(Number(e.target.value))}
                      aria-label="Estimated monthly pushes"
                      className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-indigo-200 accent-indigo-600"
                    />
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {data.packs.map((pack, idx) => {
                  const perThousand = ((pack.priceInr / pack.credits) * 1000).toFixed(2);
                  const tierHint =
                    idx === 0
                      ? "Small Starter"
                      : pack.popular
                        ? "Most Popular"
                        : "High-Volume Scale";
                  return (
                    <div
                      key={pack.id}
                      className={`relative flex flex-col justify-between rounded-xl border p-5 transition-all hover:shadow-md ${
                        pack.popular
                          ? "border-indigo-500 bg-indigo-50/25 ring-2 ring-indigo-500/20"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-bold text-slate-900">
                            {pack.name}
                          </span>
                          <Badge variant={pack.popular ? "default" : "neutral"}>
                            {tierHint}
                          </Badge>
                        </div>

                        <div className="mt-3 flex items-baseline gap-2">
                          <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                            ₹{pack.priceInr.toLocaleString("en-IN")}
                          </span>
                          <span className="text-xs text-slate-500">
                            one-time
                          </span>
                        </div>

                        <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2.5">
                          <p className="flex items-center gap-1.5 text-sm font-semibold text-indigo-700">
                            <Coins className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {pack.credits.toLocaleString("en-IN")} credits
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            ~₹{perThousand} per 1,000 pushes &middot; Never expires
                          </p>
                        </div>
                      </div>

                      <Button
                        className="mt-5 w-full"
                        variant={pack.popular ? "primary" : "outline"}
                        disabled={buyingPackId !== null}
                        onClick={() => void handleBuyPack(pack.id)}
                      >
                        {buyingPackId === pack.id ? "Redirecting to payment..." : "Buy Credits"}
                      </Button>
                    </div>
                  );
                })}
              </div>

              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Amounts are locked server-side and verified with the gateway before credits are added.
              </p>
            </CardContent>
          </Card>

          {/* Credit Ledger */}
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-4.5 w-4.5 text-slate-600" aria-hidden="true" />
                    Credit Ledger
                  </CardTitle>
                  <CardDescription>
                    Immutable record of monthly renewals, top-ups, campaign debits, and refunds.
                  </CardDescription>
                </div>
                <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                  {[
                    { id: "all", label: "All" },
                    { id: "purchase", label: "Top-Ups" },
                    { id: "renewal", label: "Renewals" },
                    { id: "debit", label: "Debits & Refunds" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setLedgerFilter(f.id as "all" | "purchase" | "renewal" | "debit")
                      }
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        ledgerFilter === f.id
                          ? "bg-white text-indigo-700 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {(() => {
                const filteredLedger = data.wallet.recentLedger.filter((entry) => {
                  if (ledgerFilter === "all") return true;
                  const t = entry.type.toLowerCase();
                  if (ledgerFilter === "purchase") return t.includes("purchase");
                  if (ledgerFilter === "renewal") return t.includes("free") || t.includes("reset");
                  return t.includes("debit") || t.includes("refund");
                });
                if (filteredLedger.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
                      <History className="h-8 w-8 text-slate-300" aria-hidden="true" />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        No matching ledger entries
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Monthly renewals, credit pack purchases, and campaign debits will appear here.
                      </p>
                    </div>
                  );
                }
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="py-2.5 pr-4">Activity</th>
                          <th className="py-2.5 pr-4">Type</th>
                          <th className="py-2.5 pr-4">Date</th>
                          <th className="py-2.5 pr-4 text-right">Credits</th>
                          <th className="py-2.5 text-right">Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredLedger.map((entry) => {
                          const isCredit = entry.amount >= 0;
                          const formattedDate = new Date(entry.createdAt).toLocaleDateString("en-IN", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          });
                          return (
                            <tr key={entry.id} className="hover:bg-slate-50/70">
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-2 font-medium text-slate-900">
                                  <span
                                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                                      isCredit
                                        ? "bg-emerald-50 text-emerald-600"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {isCredit ? (
                                      <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : (
                                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                  </span>
                                  <span>{entry.description}</span>
                                </div>
                              </td>
                              <td className="py-3 pr-4">
                                <Badge variant={isCredit ? "success" : "neutral"}>
                                  {entry.type.replace(/_/g, " ")}
                                </Badge>
                              </td>
                              <td className="py-3 pr-4 text-xs text-slate-500">
                                {formattedDate}
                              </td>
                              <td
                                className={`py-3 pr-4 text-right font-mono font-semibold ${
                                  isCredit ? "text-emerald-700" : "text-slate-900"
                                }`}
                              >
                                {isCredit
                                  ? `+${entry.amount.toLocaleString("en-IN")}`
                                  : entry.amount.toLocaleString("en-IN")}
                              </td>
                              <td className="py-3 text-right font-mono text-slate-700">
                                {entry.balanceAfter.toLocaleString("en-IN")}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl py-10 text-sm text-slate-500">
          Loading billing...
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
