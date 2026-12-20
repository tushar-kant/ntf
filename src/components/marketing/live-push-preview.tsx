"use client";

import { useState } from "react";
import Link from "next/link";
import { BellRing, Monitor, Smartphone } from "lucide-react";
import { buttonClassName } from "@/components/ui/button";

export function LivePushPreview({
  defaultSiteName,
  defaultTitle,
  defaultBody,
}: {
  defaultSiteName: string;
  defaultTitle: string;
  defaultBody: string;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [body, setBody] = useState(defaultBody);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
          Interactive Preview
        </span>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setDevice("desktop")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
              device === "desktop"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setDevice("mobile")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
              device === "mobile"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Mobile
          </button>
        </div>
      </div>

      <div
        className={`mx-auto mt-4 rounded-2xl bg-slate-900 p-4 text-white shadow-md ${
          device === "mobile" ? "max-w-[290px]" : "w-full"
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
            <BellRing className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="truncate font-medium">{defaultSiteName}</span>
              <span>now</span>
            </div>
            <p className="mt-0.5 text-sm font-semibold text-white">
              {title || defaultTitle}
            </p>
            <p className="mt-0.5 text-xs text-slate-300">
              {body || defaultBody}
            </p>
            <p className="mt-2 border-t border-slate-800 pt-1.5 text-[10px] text-slate-400">
              Powered by{" "}
              <Link href="/" className="font-semibold text-indigo-400 hover:underline">
                NotifyBuff
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Customize title..."
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
        />
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Customize message..."
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Want to test a real browser push?</span>
        <Link
          href="/demo"
          className={buttonClassName({ variant: "outline", size: "sm" })}
        >
          Try Live Browser Demo
        </Link>
      </div>
    </div>
  );
}
