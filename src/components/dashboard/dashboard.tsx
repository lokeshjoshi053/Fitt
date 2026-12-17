"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DayBars, ScoreTrend, SleepChart, WeightChart } from "@/components/charts/charts";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Empty, Stat } from "@/components/ui/card";
import { TYPE_META, tint } from "@/lib/colors";
import { bedOffset, movingAverage, sleepHours } from "@/lib/stats";
import { toDisplayWeight, weightUnit } from "@/lib/units";
import type { ProgressData } from "@/server/analytics";
import { ActivityTimeline, InsightList } from "./activity";
import { DayDrawer } from "./day-drawer";
import { Heatmap } from "./heatmap";
import { KpiCard } from "./kpi-card";
import { RangeBar } from "./range-bar";
import { ScoreHero } from "./score-hero";

export function Dashboard({ data, today }: { data: ProgressData; today: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const { units, days } = data;
  const dates = Object.keys(data.details).sort();
  const pick = (date: string) => data.details[date] && setOpen(date);
  const bars = (f: (d: (typeof days)[number]) => number | null) => days.map((d) => ({ date: d.date, value: f(d) }));
  const weightData = movingAverage(data.weightPoints)
    .filter((w) => w.date >= data.from)
    .map((w) => ({ date: w.date, weight: toDisplayWeight(w.weightKg, units), avg: toDisplayWeight(w.avg, units) }));
  const sleepDays = days.filter((d) => d.bedTime && d.wakeTime);
  const bed = bedOffset(data.sleepBand.start);
  const band: [number, number] = [bed, bed + sleepHours(data.sleepBand.start, data.sleepBand.end) * 60];
  const bestDay = data.weekday.filter((w) => w.pct !== null).reduce<{ label: string; pct: number } | null>((a, w) => (!a || w.pct! > a.pct ? { label: w.label, pct: w.pct! } : a), null);
  const kpiSub = (k: string) => (k === "weight" ? `Change ${data.weightChange === null ? "–" : `${data.weightChange > 0 ? "+" : "−"}${Math.abs(toDisplayWeight(data.weightChange, units)).toFixed(1)} ${weightUnit(units)}`}` : undefined);

  return (
    <div className="space-y-5 pb-4">
      <PageHeader
        eyebrow="Analytics" title="Progress" sub={data.title}
        right={<Button variant="outline" asChild><Link href="/reports"><FileText /> Reports</Link></Button>}
      />
      <RangeBar
        view={data.view} offset={data.offset} hasPrev={data.hasPrev} compare={data.compare} canCompare={data.canCompare}
        from={data.from} to={data.to} today={today}
      />
      {data.compare && (
        <p className="text-xs text-muted">
          {data.comparing
            ? `Arrows compare with the previous period of the same length (${data.prevTitle}).`
            : "There's no earlier data to compare with for this period."}
        </p>
      )}

      {days.length === 0 ? (
        <Card><Empty text="No data for this period yet." action={<Button asChild><Link href="/">Go to Today</Link></Button>} /></Card>
      ) : (
        <>
          {data.score && <ScoreHero score={data.score} title={data.title} />}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.kpis.map((k, i) => (
              <KpiCard key={k.key} k={k.key} value={k.value} prev={k.prev} spark={k.spark} units={units} index={i} big={i < 2} sub={kpiSub(k.key)} />
            ))}
          </div>

          {data.extras && (
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Best week" value={data.extras.best ? `${data.extras.best.score}` : "–"} sub={data.extras.best ? `Week ${data.extras.best.week}` : "No completed week"} />
              <Stat label="Worst week" value={data.extras.worst ? `${data.extras.worst.score}` : "–"} sub={data.extras.worst ? `Week ${data.extras.worst.week}` : "Needs 2 weeks"} />
              <Stat label="Streak record" value={`${data.extras.streakRecord} d`} />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card>
              <CardTitle eyebrow="Trend">Weight</CardTitle>
              {weightData.length ? (
                <WeightChart data={weightData} goal={toDisplayWeight(data.goalKg, units)} unit={weightUnit(units)} dots={false} height={360} />
              ) : (
                <Empty text="No weigh-ins in this period." action={<Button asChild><Link href="/weight">Log weight</Link></Button>} />
              )}
            </Card>
            <Card>
              <CardTitle eyebrow="Generated from your data">Insights</CardTitle>
              {data.insights.length ? <InsightList insights={data.insights} /> : <Empty text="Log a few more days to see patterns." />}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card><CardTitle eyebrow="Daily">Calories</CardTitle><DayBars data={bars((d) => d.kcal)} target={data.targets.kcal} color="var(--meal)" unit="kcal" targetLabel={`Target ${data.targets.kcal} kcal`} onPick={pick} /></Card>
            <Card><CardTitle eyebrow="Daily">Protein</CardTitle><DayBars data={bars((d) => d.protein)} target={data.targets.protein} color="var(--supplement)" unit="g" targetLabel={`Target ${data.targets.protein} g`} onPick={pick} /></Card>
          </div>

          <Card>
            <CardTitle eyebrow="Drill down" action={bestDay && <span className="text-xs text-muted">Best day: <span className="font-semibold text-fg">{bestDay.label}</span></span>}>Routine heatmap</CardTitle>
            <Heatmap days={days} from={data.from} to={data.to} selected={open} onPick={pick} />
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardTitle eyebrow="Pattern">Routine by weekday</CardTitle>
              <ul className="flex h-40 items-end gap-2" aria-label="Routine completion by weekday">
                {data.weekday.map((w) => (
                  <li key={w.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="num text-[11px] text-muted">{w.pct === null ? "" : `${w.pct}`}</span>
                    <div className="w-full flex-1 overflow-hidden rounded-xl bg-track">
                      <div
                        className="mt-auto h-full origin-bottom rounded-xl bg-accent transition-transform duration-1000"
                        style={{ transform: `scaleY(${(w.pct ?? 0) / 100})`, marginTop: 0, opacity: bestDay?.label === w.label ? 1 : 0.55 }}
                      />
                    </div>
                    <span className="eyebrow">{w.label}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardTitle eyebrow="Where it slips">Time of day and most skipped</CardTitle>
              <ul className="space-y-2.5">
                {data.blocks.map((b) => (
                  <li key={b.block} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3 text-sm">
                    <span>{b.block}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-track"><span className="block h-full rounded-full bg-accent" style={{ width: `${b.pct ?? 0}%` }} /></span>
                    <span className="num text-right text-xs">{b.pct === null ? "–" : `${Math.round(b.pct)}%`}</span>
                  </li>
                ))}
              </ul>
              {data.missed.length > 0 && (
                <ul className="mt-5 space-y-2 border-t border-border pt-4">
                  {data.missed.map((m) => {
                    const { icon: Icon, color } = TYPE_META[m.type];
                    return (
                      <li key={m.label} className="flex items-center gap-2 text-sm">
                        <span className="grid size-6 shrink-0 place-items-center rounded-lg" style={{ background: tint(color), color }}><Icon className="size-3.5" /></span>
                        <span className="min-w-0 flex-1 truncate">{m.label}</span>
                        <span className="num text-xs text-warn">{Math.round(m.pct)}%</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardTitle eyebrow="Adherence">Supplements</CardTitle>
              <ul className="space-y-3">
                {data.supplements.map((s) => (
                  <li key={s.name}>
                    <p className="flex justify-between text-sm"><span>{s.name}{s.optional && <span className="text-muted"> (optional)</span>}</span><span className="num">{Math.round(s.pct)}%</span></p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-track"><div className="h-full rounded-full bg-supplement" style={{ width: `${s.pct}%` }} /></div>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardTitle eyebrow="Rest">Sleep</CardTitle>
              {sleepDays.length ? (
                <SleepChart band={band} data={days.map((d) => ({
                  date: d.date,
                  range: d.bedTime && d.wakeTime ? [bedOffset(d.bedTime), bedOffset(d.bedTime) + sleepHours(d.bedTime, d.wakeTime) * 60] as [number, number] : null,
                }))} />
              ) : (
                <Empty text="No sleep logged in this period." action={<Button asChild><Link href="/">Log sleep</Link></Button>} />
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card><CardTitle eyebrow="Safety">Caffeine</CardTitle><DayBars data={bars((d) => d.caffeineMg)} target={data.targets.caffeine} color="var(--sleep)" unit="mg" targetLabel={`Limit ${data.targets.caffeine} mg`} onPick={pick} /></Card>
            {data.scoreTrend.length >= 2 && <Card><CardTitle eyebrow="History">Weekly score</CardTitle><ScoreTrend data={data.scoreTrend} /></Card>}
          </div>

          {data.timeline.length > 0 && (
            <Card><CardTitle eyebrow="Latest">Activity</CardTitle><ActivityTimeline days={data.timeline} /></Card>
          )}
          <p className="text-xs text-muted">Averages leave out today until it&apos;s over.</p>
        </>
      )}
      <DayDrawer detail={open ? data.details[open] ?? null : null} dates={dates} units={units} onClose={() => setOpen(null)} onGo={setOpen} />
    </div>
  );
}
