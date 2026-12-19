"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/cn";
import type { KpiKey } from "@/lib/analytics";
import type { Units } from "@/lib/types";
import { toDisplayWeight, weightUnit } from "@/lib/units";

type Meta = { label: string; digits: number; suffix: string; good: "up" | "down" | "neutral"; color: string; hint?: string };

export const KPI_META: Record<KpiKey, Meta> = {
  routine: { label: "Routine adherence", digits: 0, suffix: "%", good: "up", color: "var(--accent)" },
  weight: { label: "Average weight", digits: 1, suffix: "", good: "down", color: "var(--accent)" },
  kcal: { label: "Avg calories", digits: 0, suffix: " kcal", good: "neutral", color: "var(--meal)", hint: "Days with food logged" },
  protein: { label: "Avg protein", digits: 0, suffix: " g", good: "up", color: "var(--supplement)" },
  supplements: { label: "Supplements taken", digits: 0, suffix: "%", good: "up", color: "var(--supplement)" },
  workouts: { label: "Workouts done", digits: 0, suffix: "", good: "up", color: "var(--workout)" },
  sleep: { label: "Avg sleep", digits: 1, suffix: " h", good: "up", color: "var(--sleep)" },
  bedSd: { label: "Bedtime drift", digits: 0, suffix: " min", good: "down", color: "var(--sleep)", hint: "± minutes; lower is steadier" },
  steps: { label: "Avg steps", digits: 0, suffix: "", good: "up", color: "var(--habit)" },
  water: { label: "Avg water", digits: 1, suffix: " L", good: "up", color: "var(--water)" },
};

/** One cell of the fused metric sheet. The parent supplies the hairline grid. */
export function KpiCard({ k, value, prev, spark, units, big, sub }: {
  k: KpiKey; value: number | null; prev: number | null; spark: (number | null)[]; units: Units; index?: number; big?: boolean; sub?: string;
}) {
  const m = KPI_META[k];
  const isWeight = k === "weight";
  const shown = value === null ? null : isWeight ? toDisplayWeight(value, units) : value;
  const suffix = isWeight ? ` ${weightUnit(units)}` : m.suffix;
  const diff = value !== null && prev !== null ? (isWeight ? toDisplayWeight(value, units) - toDisplayWeight(prev, units) : value - prev) : null;
  const flat = diff !== null && Math.abs(diff) < Math.pow(10, -m.digits) / 2;
  const tone = diff === null || flat || m.good === "neutral" ? "text-muted" : (diff > 0) === (m.good === "up") ? "text-accent" : "text-warn";
  const Arrow = diff === null || flat ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <article className={cn("cell group flex flex-col justify-between overflow-hidden p-5 sm:p-6", big && "col-span-2 sm:p-8")}>
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-2">
          <p className="eyebrow">{m.label}</p>
          {diff !== null && (
            <span className={cn("num flex items-center gap-0.5 rounded-full border border-border px-2 py-0.5 text-xs font-medium", tone)} title="Change vs previous period">
              <Arrow className="size-3" aria-hidden />
              {flat ? "0" : `${diff > 0 ? "+" : "−"}${Math.abs(diff).toLocaleString("en-IN", { maximumFractionDigits: m.digits, minimumFractionDigits: m.digits })}`}
              <span className="sr-only"> versus the previous period</span>
            </span>
          )}
        </div>
        <p className={cn("display num mt-5 transition-transform duration-500 group-hover:translate-x-1", big ? "text-[clamp(3.5rem,7vw,6.5rem)]" : "text-[clamp(2.25rem,3.4vw,3.25rem)]")}>
          {shown === null ? "–" : <AnimatedNumber value={shown} digits={m.digits} />}
          {shown !== null && suffix.trim() && <span className="ml-1.5 text-sm font-normal tracking-normal text-muted">{suffix.trim()}</span>}
        </p>
        {(sub ?? m.hint) && <p className="mt-2 text-xs text-muted">{sub ?? m.hint}</p>}
      </div>
      <div className={cn("relative z-10 mt-6", big && "mt-10")}><Sparkline data={spark} color={m.color} height={big ? 72 : 40} /></div>
    </article>
  );
}
