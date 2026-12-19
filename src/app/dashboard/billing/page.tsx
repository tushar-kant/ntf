"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Coins, RefreshCw } from "lucide-react";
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
  const [buyingPackId, setBuyingPackId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadWallet = useCallback(async () => {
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Credits &amp; Billing
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            One universal wallet for Web Push, Email campaigns, and metered features.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadWallet()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {statusMessage ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {loading || !data ? (
        <Card>
          <CardContent className="py-10 text-sm text-slate-500">
            Loading wallet balance...
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Wallet Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Available Credits</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">
                  {data.wallet.totalCredits.toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Charged only on accepted deliveries
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Free Monthly Allowance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-indigo-600">
                  {data.wallet.freeCredits.toLocaleString("en-IN")} /{" "}
                  {data.freeMonthlyAllowance.toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Renews on the 1st of each month (UTC)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Purchased Credits</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">
                  {data.wallet.paidCredits.toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Never expire across monthly resets
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Credit Packs */}
          <Card>
            <CardHeader>
              <CardTitle>Top Up Credit Packs</CardTitle>
              <CardDescription>
                Rates: {data.rates.pushRecipient} credit / push recipient &middot;{" "}
                {data.rates.emailRecipient} credits / email recipient &middot;{" "}
                {data.rates.pushAndEmailRecipient} credits / push + email
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.packs.map((pack) => (
                  <div
                    key={pack.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">
                          {pack.name}
                        </span>
                        {pack.popular ? <Badge variant="default">Popular</Badge> : null}
                      </div>
                      <div className="mt-2 text-2xl font-bold text-slate-900">
                        ₹{pack.priceInr.toLocaleString("en-IN")}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-indigo-700 font-medium">
                        <Coins className="h-4 w-4" aria-hidden="true" />
                        {pack.credits.toLocaleString("en-IN")} credits
                      </p>
                    </div>

                    <Button
                      className="mt-4 w-full"
                      disabled={buyingPackId !== null}
                      onClick={() => void handleBuyPack(pack.id)}
                    >
                      {buyingPackId === pack.id ? "Redirecting..." : "Buy Credits"}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Credit Ledger */}
          <Card>
            <CardHeader>
              <CardTitle>Credit Ledger</CardTitle>
              <CardDescription>
                Immutable record of monthly renewals, purchases, debits, and refunds.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.wallet.recentLedger.length === 0 ? (
                <p className="text-sm text-slate-500">No ledger entries yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2 pr-4">Description</th>
                        <th className="py-2 pr-4">Type</th>
                        <th className="py-2 pr-4 text-right">Credits</th>
                        <th className="py-2 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.wallet.recentLedger.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2.5 pr-4 text-slate-900">
                            {entry.description}
                          </td>
                          <td className="py-2.5 pr-4">
                            <Badge variant="neutral">{entry.type}</Badge>
                          </td>
                          <td
                            className={`py-2.5 pr-4 text-right font-mono font-medium ${
                              entry.amount >= 0 ? "text-emerald-700" : "text-slate-900"
                            }`}
                          >
                            {entry.amount >= 0 ? `+${entry.amount}` : entry.amount}
                          </td>
                          <td className="py-2.5 text-right font-mono text-slate-700">
                            {entry.balanceAfter.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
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
