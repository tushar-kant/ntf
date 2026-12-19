import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireAuth } from "@/services/auth.service";
import { getWalletSummary } from "@/services/wallet.service";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function AuthenticatedDashboard({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  let auth;
  try {
    auth = await requireAuth();
  } catch {
    redirect("/login");
  }

  let totalCredits = 0;
  let freeCredits = 0;
  let paidCredits = 0;

  try {
    const wallet = await getWalletSummary(auth.userId);
    totalCredits = wallet.totalCredits;
    freeCredits = wallet.freeCredits;
    paidCredits = wallet.paidCredits;
  } catch {
    redirect("/login");
  }

  return (
    <DashboardShell
      userName={auth.name || auth.email.split("@")[0]}
      userEmail={auth.email}
      userRole={auth.role}
      totalCredits={totalCredits}
      freeCredits={freeCredits}
      paidCredits={paidCredits}
    >
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading NotifyBuff workspace...
        </div>
      }
    >
      <AuthenticatedDashboard>{children}</AuthenticatedDashboard>
    </Suspense>
  );
}
