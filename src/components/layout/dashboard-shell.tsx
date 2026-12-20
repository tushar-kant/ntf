"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronRight,
  Coins,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
  UserCircle2,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/onboarding", label: "Guided Setup", icon: Sparkles },
  { href: "/dashboard/websites", label: "Websites", icon: Globe },
  { href: "/dashboard/developer", label: "Developer Hub", icon: Terminal },
  { href: "/dashboard/billing", label: "Credits & Billing", icon: Coins },
  { href: "/dashboard/settings/profile", label: "Settings", icon: Settings },
];

function getBreadcrumbs(pathname: string): Array<{ label: string; href: string }> {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs: Array<{ label: string; href: string }> = [];

  let current = "";
  for (const segment of segments) {
    current += `/${segment}`;
    const label =
      segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " ");
    crumbs.push({ label, href: current });
  }
  return crumbs;
}

export interface DashboardShellProps {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  userRole?: "user" | "admin";
  totalCredits: number;
  freeCredits: number;
  paidCredits: number;
}

export function DashboardShell({
  children,
  userName,
  userEmail,
  userRole = "user",
  totalCredits = 0,
  freeCredits = 0,
  paidCredits = 0,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const breadcrumbs = getBreadcrumbs(pathname);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Dashboard navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                active ? "text-indigo-600" : "text-slate-400"
              )}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
      {userRole === "admin" ? (
        <Link
          href="/admin"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname.startsWith("/admin")
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <ShieldCheck
            className={cn(
              "h-4 w-4 shrink-0",
              pathname.startsWith("/admin") ? "text-indigo-600" : "text-slate-400"
            )}
            aria-hidden="true"
          />
          <span>Admin Panel</span>
        </Link>
      ) : null}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <BrandLogo href="/dashboard" />
        </div>
        {renderNavLinks()}
        <div className="border-t border-slate-200 p-4">
          <Link
            href="/dashboard/billing"
            className="block rounded-lg border border-slate-200 bg-slate-50 p-3 transition-colors hover:border-indigo-300"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-900">Credit Wallet</p>
              <span className="font-mono text-xs font-bold text-indigo-600">
                {(totalCredits ?? 0).toLocaleString("en-IN")} cr
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {(freeCredits ?? 0).toLocaleString("en-IN")} free &middot;{" "}
              {(paidCredits ?? 0).toLocaleString("en-IN")} purchased
            </p>
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <BrandLogo href="/dashboard" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/dashboard/billing"
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
            >
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{(totalCredits ?? 0).toLocaleString("en-IN")} Credits</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Docs</span>
            </Link>
            <Badge variant="neutral" className="hidden sm:inline-flex" title={userEmail}>
              <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {userName}
            </Badge>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{signingOut ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </header>

        {/* Breadcrumbs */}
        <div className="border-b border-slate-200 bg-white/70 px-4 py-2.5 sm:px-6">
          <nav className="flex items-center gap-1.5 text-xs text-slate-500" aria-label="Breadcrumb">
            {breadcrumbs.map((crumb, index) => (
              <span key={crumb.href} className="flex items-center gap-1.5">
                {index > 0 ? (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                ) : null}
                <Link
                  href={crumb.href}
                  className={cn(
                    "hover:text-slate-900",
                    index === breadcrumbs.length - 1
                      ? "font-medium text-slate-900"
                      : ""
                  )}
                >
                  {crumb.label}
                </Link>
              </span>
            ))}
          </nav>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
