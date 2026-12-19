import Link from "next/link";
import { BellRing } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 text-slate-900 font-semibold tracking-tight",
        className
      )}
    >
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
        <BellRing className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="text-lg">NotifyBuff</span>
    </Link>
  );
}
