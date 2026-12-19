import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Globe, ShieldCheck, Users } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { requireAdmin } from "@/services/auth.service";

export const metadata: Metadata = {
  title: "Admin Panel",
};

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await connection();

  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <BrandLogo href="/admin" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin / Owner
            </span>
            <nav className="hidden sm:flex items-center gap-4 text-sm font-medium text-slate-600">
              <Link href="/admin" className="hover:text-slate-900">
                Overview
              </Link>
              <Link href="/admin/users" className="inline-flex items-center gap-1.5 hover:text-slate-900">
                <Users className="h-4 w-4" aria-hidden="true" />
                Users
              </Link>
              <Link href="/admin/projects" className="inline-flex items-center gap-1.5 hover:text-slate-900">
                <Globe className="h-4 w-4" aria-hidden="true" />
                Websites
              </Link>
              <Link href="/admin/abuse-reports" className="hover:text-slate-900">
                Abuse Reports
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:inline">{admin.email}</span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Customer Dashboard
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Verifying admin access...
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
