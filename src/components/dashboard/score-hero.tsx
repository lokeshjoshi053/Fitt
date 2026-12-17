"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Card } from "@/components/ui/card";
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
    <Card className="relative overflow-hidden p-6">
      <div className="pointer-events-none absolute -left-10 -top-10 size-52 rounded-full blur-3xl" style={{ background: `color-mix(in srgb, ${color} 18%, transparent)` }} aria-hidden />
      <div className="relative grid grid-cols-1 gap-8 md:grid-cols-[15rem_1fr] md:items-center">
        <div className="text-center">
          <p className="eyebrow mb-2">Performance score</p>
          <div className="relative mx-auto w-full max-w-[15rem]">
            <svg viewBox="0 0 200 112" className="w-full" role="img" aria-label={`Score ${score.value} out of 100, grade ${score.grade}`}>
              <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--track)" strokeWidth="14" strokeLinecap="round" />
              <path
                d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
                strokeDasharray={arc} strokeDashoffset={arc * (1 - (on ? score.value / 100 : 0))}
                style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(.2,.8,.2,1)", filter: `drop-shadow(0 0 8px color-mix(in srgb, ${color} 60%, transparent))` }}
              />
            </svg>
            <div className="absolute inset-x-0 bottom-0 text-center">
              <p className="display num text-6xl"><AnimatedNumber value={score.value} /></p>
            </div>
          </div>
          <p className="mt-3 flex items-center justify-center gap-3 text-sm">
            <span className="grid size-8 place-items-center rounded-xl border-2 font-bold" style={{ borderColor: color, color }}>{score.grade}</span>
            {diff !== null && (
              <span className={`num flex items-center gap-1 text-xs ${diff >= 0 ? "text-accent" : "text-warn"}`}>
                {diff >= 0 ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
                {diff >= 0 ? "+" : "−"}{Math.abs(diff)} vs previous
              </span>
            )}
          </p>
          <p className="mt-1 text-xs text-muted">{title}</p>
        </div>
        <ul className="space-y-4">
          {(Object.keys(WEIGHTS) as MetricKey[]).map((k, i) => (
            <li key={k}>
              <p className="flex items-baseline justify-between text-sm">
                <span>{LABEL[k]} <span className="eyebrow ml-1">{Math.round(WEIGHTS[k] * 100)} pts</span></span>
                <span className="num font-semibold">{Math.round(score.metrics[k] * 100)}%</span>
              </p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-track">
                <div
                  className="h-full rounded-full"
                  style={{ width: on ? `${score.metrics[k] * 100}%` : 0, background: color, transition: `width 1.1s cubic-bezier(.2,.8,.2,1) ${i * 0.08}s` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
