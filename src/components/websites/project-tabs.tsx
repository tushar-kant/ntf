"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  LayoutGrid,
  Send,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const base = `/dashboard/websites/${projectId}`;

  const tabs = [
    { href: base, label: "Overview", icon: LayoutGrid, exact: true },
    { href: `${base}/campaigns`, label: "Campaigns", icon: Send },
    { href: `${base}/automations`, label: "Automations", icon: Zap },
    { href: `${base}/subscribers`, label: "Subscribers", icon: Users },
    { href: `${base}/analytics`, label: "Analytics", icon: BarChart3 },
    { href: `${base}/setup`, label: "Setup & Widget", icon: Wrench },
  ];

  return (
    <div className="mx-auto mb-6 max-w-5xl border-b border-slate-200">
      <nav
        className="-mb-px flex gap-1 overflow-x-auto"
        aria-label="Website sections"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact
            ? pathname === tab.href
            : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
                active
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
