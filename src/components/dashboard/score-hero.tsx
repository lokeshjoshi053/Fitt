"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import type { Grade, MetricKey } from "@/lib/score";
import { WEIGHTS } from "@/lib/score";

const LABEL: Record<MetricKey, string> = { routine: "Routine", calories: "Calories in range", protein: "Protein target", workouts: "Workouts", sleep: "Sleep consistency" };
const GRADE_COLOR: Record<Grade, string> = { A: "var(--accent)", B: "var(--workout)", C: "var(--warn)", D: "var(--danger)" };

export function ScoreHero({ score, title }: { score: { value: number; grade: Grade; metrics: Record<MetricKey, number>; prev: number | null }; title: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(t);
  }, []);
  const arc = Math.PI * 80;
  const color = GRADE_COLOR[score.grade];
  const diff = score.prev === null ? null : score.value - score.prev;
  return (
    <section className="stage rounded-[32px] p-6 sm:p-10">
      <div className="pointer-events-none absolute -left-24 -top-24 -z-10 size-96 rounded-full" style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${color} 26%, transparent), transparent)` }} aria-hidden />
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
        <div>
          <p className="eyebrow">Performance score</p>
          <div className="relative mt-6 max-w-[26rem]">
            <svg viewBox="0 0 200 112" className="w-full" role="img" aria-label={`Score ${score.value} out of 100, grade ${score.grade}`}>
              <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--track)" strokeWidth="5" strokeLinecap="round" />
              <path
                d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
                strokeDasharray={arc} strokeDashoffset={arc * (1 - (on ? score.value / 100 : 0))}
                style={{ transition: "stroke-dashoffset 1.6s cubic-bezier(.2,.8,.2,1)", filter: `drop-shadow(0 0 10px ${color})` }}
              />
            </svg>
            <p className="mega mega-fill absolute inset-x-0 bottom-0 text-center !text-[clamp(6rem,13vw,10rem)]" style={{ ["--accent" as string]: color }}>
              <AnimatedNumber value={score.value} />
            </p>
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-4 text-sm">
            <span className="grid size-10 place-items-center rounded-2xl border-2 text-lg font-bold" style={{ borderColor: color, color }}>{score.grade}</span>
            {diff !== null && (
              <span className={`num flex items-center gap-1 text-xs ${diff >= 0 ? "text-accent" : "text-warn"}`}>
                {diff >= 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
                {diff >= 0 ? "+" : "−"}{Math.abs(diff)} vs previous
              </span>
            )}
            <span className="text-xs text-muted">{title}</span>
          </p>
        </div>
        <ul className="space-y-6">
          {(Object.keys(WEIGHTS) as MetricKey[]).map((k, i) => (
            <li key={k}>
              <p className="flex items-end justify-between gap-3">
                <span className="text-sm">{LABEL[k]} <span className="eyebrow ml-1">{Math.round(WEIGHTS[k] * 100)} pts</span></span>
                <span className="display num text-3xl">{Math.round(score.metrics[k] * 100)}<span className="text-base text-muted">%</span></span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-track">
                <div
                  className="h-full rounded-full"
                  style={{ width: on ? `${score.metrics[k] * 100}%` : 0, background: color, boxShadow: `0 0 14px ${color}`, transition: `width 1.3s cubic-bezier(.2,.8,.2,1) ${i * 0.1}s` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
