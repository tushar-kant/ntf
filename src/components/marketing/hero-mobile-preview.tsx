"use client";

import { useEffect, useState } from "react";
import { BellRing, CheckCircle2, Sparkles, Wifi } from "lucide-react";

const SAMPLE_PUSHES = [
  {
    id: 1,
    app: "Your Store",
    time: "now",
    title: "⚡ Weekend Flash Sale: 25% Off",
    body: "Use code WEEKEND25 before midnight. Tap to shop.",
    cta: "Shop Now",
    accent: "bg-indigo-600",
  },
  {
    id: 2,
    app: "TechBlog",
    time: "now",
    title: "📘 New Guide Published",
    body: "How to double repeat traffic with 1-click Web Push.",
    cta: "Read Article",
    accent: "bg-emerald-600",
  },
  {
    id: 3,
    app: "CloudApp",
    time: "now",
    title: "🎉 Your Q4 Export is Ready",
    body: "Click to download your report (0 credits wasted on expired devices).",
    cta: "Download",
    accent: "bg-violet-600",
  },
];

export function HeroMobilePreview() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SAMPLE_PUSHES.length);
      setAnimKey((k) => k + 1);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  const current = SAMPLE_PUSHES[activeIndex];
  const nextPush = SAMPLE_PUSHES[(activeIndex + 1) % SAMPLE_PUSHES.length];

  return (
    <div className="relative mx-auto w-full max-w-[310px]">
      {/* Soft ambient glow */}
      <div
        aria-hidden="true"
        className="absolute -inset-5 rounded-[3rem] bg-gradient-to-tr from-indigo-200/50 via-violet-100/40 to-emerald-100/50 blur-2xl"
      />

      {/* White / Silver Mobile Frame */}
      <div className="animate-nb-float relative rounded-[2.6rem] border-[6px] border-slate-200 bg-white p-2.5 shadow-2xl shadow-indigo-100/80 ring-1 ring-slate-300/70">
        {/* Dynamic Island */}
        <div className="mx-auto mb-2.5 h-4 w-24 rounded-full bg-slate-900" />

        {/* Light Screen */}
        <div className="relative h-[435px] overflow-hidden rounded-[2rem] border border-slate-100 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 p-4 text-slate-900">
          {/* Status bar */}
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>12:39</span>
            <span className="inline-flex items-center gap-1">
              <Wifi className="h-3 w-3 text-slate-700" />
              5G
            </span>
          </div>

          {/* Lockscreen Clock */}
          <div className="mt-4 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-600">
              Sunday, Dec 20
            </p>
            <p className="text-4xl font-extrabold tracking-tight text-slate-900">
              12:39
            </p>
          </div>

          {/* Animated Incoming Push Notification (Frosted White Card) */}
          <div
            key={animKey}
            className="animate-nb-push-in relative z-10 mt-5 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-lg shadow-slate-200/70 backdrop-blur-md"
          >
            <div className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${current.accent} text-white shadow-sm`}
              >
                <BellRing className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-bold uppercase tracking-wide text-slate-700">
                    {current.app}
                  </span>
                  <span>{current.time}</span>
                </div>
                <p className="mt-0.5 text-xs font-bold leading-snug text-slate-900">
                  {current.title}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">
                  {current.body}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                    {current.cta}
                  </span>
                  <span className="text-[10px] font-medium text-emerald-700">
                    <CheckCircle2 className="mr-0.5 inline h-3 w-3 text-emerald-600" />
                    Accepted
                  </span>
                </div>
                <div className="mt-2 border-t border-slate-100 pt-1.5 text-[9px] text-slate-400">
                  Powered by{" "}
                  <a
                    href="/"
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    NotifyBuff
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Stacked Second Notification Peek */}
          <div className="mx-2 -mt-2 rounded-b-2xl border border-t-0 border-slate-200/80 bg-white/75 px-3.5 py-2.5 shadow-sm backdrop-blur">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="truncate font-semibold text-slate-700">
                {nextPush.title}
              </span>
              <span className="shrink-0 text-slate-400">2m ago</span>
            </div>
          </div>

          {/* Interactive Bottom Pill */}
          <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white/90 px-3 py-2 shadow-sm backdrop-blur">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <div className="flex gap-1">
                {SAMPLE_PUSHES.map((item, idx) => (
                  <span
                    key={item.id}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeIndex ? "w-4 bg-indigo-600" : "w-1.5 bg-slate-300"
                    }`}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveIndex((prev) => (prev + 1) % SAMPLE_PUSHES.length);
                setAnimKey((k) => k + 1);
              }}
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-semibold text-white transition hover:bg-indigo-700"
            >
              Next Push &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
