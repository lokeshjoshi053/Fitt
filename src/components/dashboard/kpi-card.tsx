"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { motion } from "motion/react";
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

export function KpiCard({ k, value, prev, spark, units, index, big, sub }: {
  k: KpiKey; value: number | null; prev: number | null; spark: (number | null)[]; units: Units; index: number; big?: boolean; sub?: string;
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
    <motion.article
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn("surface hover-lift relative flex flex-col justify-between overflow-hidden rounded-[22px] p-4", big && "col-span-2 p-5")}
    >
      <div>
        <p className="eyebrow">{m.label}</p>
        <div className="mt-3 flex items-end justify-between gap-2">
          <p className={cn("display num", big ? "text-5xl" : "text-[2rem]")}>
            {shown === null ? "–" : <AnimatedNumber value={shown} digits={m.digits} />}
            {shown !== null && suffix.trim() && <span className="ml-1 text-sm font-normal tracking-normal text-muted">{suffix.trim()}</span>}
          </p>
          {diff !== null && (
            <span className={cn("num flex items-center gap-0.5 rounded-full bg-fg/[0.06] px-2 py-1 text-xs font-medium", tone)} title="Change vs previous period">
              <Arrow className="size-3" aria-hidden />
              {flat ? "0" : `${diff > 0 ? "+" : "−"}${Math.abs(diff).toLocaleString("en-IN", { maximumFractionDigits: m.digits, minimumFractionDigits: m.digits })}`}
              <span className="sr-only"> versus the previous period</span>
            </span>
          )}
        </div>
        {(sub ?? m.hint) && <p className="mt-1.5 text-xs text-muted">{sub ?? m.hint}</p>}
      </div>
      <div className={cn("mt-4", big && "mt-6")}><Sparkline data={spark} color={m.color} height={big ? 56 : 36} /></div>
    </motion.article>
  );
}
