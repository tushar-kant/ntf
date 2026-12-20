"use client";

import { ArrowDown, BellRing, Filter } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface OptInFunnelProps {
  impressions: number;
  accepted: number;
  rejected: number;
  dismissed: number;
  acceptRatePercent: number;
}

export interface PushFunnelProps {
  targeted: number;
  accepted: number;
  shown: number;
  clicked: number;
  dismissed: number;
}

interface TaperStage {
  label: string;
  count: number;
  /** Width % relative to the top stage (0-100) */
  widthPercent: number;
  /** Step-to-step conversion % from previous stage */
  stepPercent?: number;
  fillClass: string;
}

function pct(part: number, total: number): number {
  if (total <= 0 || part <= 0) return 0;
  return Math.min(100, Number(((part / total) * 100).toFixed(1)));
}

function TaperedFunnelGraphic({ stages }: { stages: TaperStage[] }) {
  // Clamp visual widths between 28% and 100% so centered trapezoids stay legible
  const visualWidths = stages.map((s, idx) => {
    if (idx === 0) return 100;
    const clamped = Math.max(28, Math.min(100, s.widthPercent));
    return clamped;
  });

  return (
    <div className="space-y-1.5">
      {stages.map((stage, idx) => {
        const topWidth = idx === 0 ? 100 : visualWidths[idx - 1];
        const bottomWidth = visualWidths[idx];
        const insetPct = Math.max(0, ((topWidth - bottomWidth) / (2 * topWidth)) * 100);
        const clipPath = `polygon(0% 0%, 100% 0%, ${100 - insetPct}% 100%, ${insetPct}% 100%)`;

        return (
          <div key={stage.label} className="flex flex-col items-center">
            {idx > 0 && stage.stepPercent !== undefined ? (
              <div className="mb-1 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                <ArrowDown className="h-2.5 w-2.5 text-slate-400" aria-hidden="true" />
                {stage.stepPercent}% from previous
              </div>
            ) : null}

            <div
              className="relative flex h-11 items-center justify-center transition-all duration-300"
              style={{ width: `${topWidth}%` }}
            >
              <div
                className={`absolute inset-0 shadow-xs ${stage.fillClass}`}
                style={{ clipPath }}
              />
              <div className="relative z-10 flex items-center gap-2 px-3 text-center text-white">
                <span className="text-xs font-semibold tracking-tight drop-shadow-2xs">
                  {stage.label}
                </span>
                <span className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-[11px] font-bold">
                  {stage.count.toLocaleString("en-IN")}
                </span>
                <span className="text-[11px] font-medium text-white/90">
                  ({stage.widthPercent}%)
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ConversionFunnels({
  optInFunnel,
  pushFunnel,
}: {
  optInFunnel: OptInFunnelProps;
  pushFunnel: PushFunnelProps;
}) {
  const optInBase = optInFunnel.impressions;
  const optInStages: TaperStage[] = [
    {
      label: "Widget Impressions",
      count: optInFunnel.impressions,
      widthPercent: optInBase > 0 ? 100 : 0,
      fillClass: "bg-gradient-to-r from-indigo-600 to-indigo-500",
    },
    {
      label: "Accepted (Subscribed)",
      count: optInFunnel.accepted,
      widthPercent: pct(optInFunnel.accepted, optInBase),
      stepPercent: pct(optInFunnel.accepted, optInBase),
      fillClass: "bg-gradient-to-r from-emerald-600 to-emerald-500",
    },
  ];

  const pushBase = pushFunnel.targeted;
  const shownPctOfBase = pct(pushFunnel.shown, pushBase);
  const clickedPctOfBase = pct(pushFunnel.clicked, pushBase);

  const pushStages: TaperStage[] = [
    {
      label: "Targeted",
      count: pushFunnel.targeted,
      widthPercent: pushBase > 0 ? 100 : 0,
      fillClass: "bg-gradient-to-r from-slate-700 to-slate-600",
    },
    {
      label: "Accepted",
      count: pushFunnel.accepted,
      widthPercent: pct(pushFunnel.accepted, pushBase),
      stepPercent: pct(pushFunnel.accepted, pushBase),
      fillClass: "bg-gradient-to-r from-indigo-600 to-indigo-500",
    },
    {
      label: "Shown",
      count: pushFunnel.shown,
      widthPercent: shownPctOfBase,
      stepPercent: pct(pushFunnel.shown, pushFunnel.accepted),
      fillClass: "bg-gradient-to-r from-sky-600 to-sky-500",
    },
    {
      label: "Clicked",
      count: pushFunnel.clicked,
      widthPercent: clickedPctOfBase,
      stepPercent: pct(
        pushFunnel.clicked,
        pushFunnel.shown > 0 ? pushFunnel.shown : pushFunnel.accepted
      ),
      fillClass: "bg-gradient-to-r from-emerald-600 to-emerald-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Opt-In Bell / Widget Funnel */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BellRing className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            Opt-In Bell / Widget Funnel
          </CardTitle>
          <CardDescription className="text-xs">
            Visitor conversion from bell/widget impression to push opt-in ({optInFunnel.acceptRatePercent}% acceptance).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <TaperedFunnelGraphic stages={optInStages} />

          {/* Drop-off breakdown */}
          <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-rose-700">Rejected (Denied)</span>
              <span className="font-mono font-semibold text-slate-900">
                {optInFunnel.rejected.toLocaleString("en-IN")}{" "}
                <span className="text-[11px] font-normal text-slate-500">
                  ({pct(optInFunnel.rejected, optInBase)}%)
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-amber-700">Dismissed / Later</span>
              <span className="font-mono font-semibold text-slate-900">
                {optInFunnel.dismissed.toLocaleString("en-IN")}{" "}
                <span className="text-[11px] font-normal text-slate-500">
                  ({pct(optInFunnel.dismissed, optInBase)}%)
                </span>
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Push Delivery & Engagement Funnel */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Push Delivery &amp; Engagement Funnel
          </CardTitle>
          <CardDescription className="text-xs">
            End-to-end push flow from targeted subscribers to shown and clicked.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <TaperedFunnelGraphic stages={pushStages} />

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
            <span className="font-medium text-slate-600">
              Cleared / Dismissed Notifications
            </span>
            <span className="font-mono font-semibold text-slate-900">
              {pushFunnel.dismissed.toLocaleString("en-IN")}{" "}
              <span className="text-[11px] font-normal text-slate-500">
                ({pct(pushFunnel.dismissed, pushFunnel.shown > 0 ? pushFunnel.shown : pushFunnel.accepted)}%)
              </span>
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
