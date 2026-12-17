import "server-only";
import { between } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  buildInsights, kpiValues, scoredDays, sparkSeries, weekdayPattern, type DayExt, type Insight, type KpiKey, type KpiValues,
} from "@/lib/analytics";
import { BLOCKS, daysBetween, istClock, shiftDate, timeBlock, type TimeBlock } from "@/lib/dates";
import { period, type View } from "@/lib/period";
import { adherence, buildReport, type Grade, type MetricKey } from "@/lib/score";
import { sleepHours } from "@/lib/stats";
import type { ItemType } from "@/lib/types";
import {
  getAllRoutineItems, getDaySummaries, getSettings, getSupplements, getWeeklyReports, getWeights, itemAppliesOn, todayFor,
} from "./data";

const s = schema;
const sortDesc = (a: string, b: string) => b.localeCompare(a);

export type DayDetail = {
  date: string;
  pct: number;
  done: number;
  total: number;
  ticked: { label: string; time: string; type: ItemType }[];
  missed: { label: string; type: ItemType }[];
  meals: { slot: string; kcal: number; protein: number; note: string }[];
  kcal: number | null;
  protein: number | null;
  weightKg: number | null;
  sleep: { bed: string; wake: string; hours: number } | null;
  steps: number | null;
  waterMl: number;
  caffeineMg: number;
};

export type TimelineDay = {
  date: string;
  events: { time: string | null; kind: "tick" | "food" | "weight" | "sleep" | "steps"; text: string; type?: ItemType }[];
};

export type ProgressData = {
  view: View;
  offset: number;
  title: string;
  from: string;
  to: string;
  hasPrev: boolean;
  compare: boolean;
  comparing: boolean;
  canCompare: boolean;
  prevTitle: string | null;
  units: "metric" | "imperial";
  goalKg: number;
  targets: { kcal: number; protein: number; caffeine: number };
  sleepBand: { start: string; end: string };
  kpis: { key: KpiKey; value: number | null; prev: number | null; spark: (number | null)[] }[];
  weightChange: number | null;
  prevWeightChange: number | null;
  score: { value: number; grade: Grade; metrics: Record<MetricKey, number>; prev: number | null } | null;
  days: DayExt[];
  weightPoints: { date: string; weightKg: number }[];
  weekday: ReturnType<typeof weekdayPattern>;
  blocks: { block: TimeBlock; pct: number | null }[];
  missed: { label: string; type: ItemType; pct: number }[];
  supplements: { name: string; pct: number; optional: boolean }[];
  scoreTrend: { label: string; score: number }[];
  insights: Insight[];
  timeline: TimelineDay[];
  details: Record<string, DayDetail>;
  extras: { best: { week: number; score: number } | null; worst: { week: number; score: number } | null; streakRecord: number } | null;
};

export type ProgressParams = { view: View; offset: number; compare: boolean; from?: string; to?: string };

export async function getProgressData(params: ProgressParams): Promise<ProgressData> {
  const settings = await getSettings();
  const today = todayFor(settings);
  const custom = params.from && params.to && params.from <= params.to ? { from: params.from, to: params.to } : undefined;
  const view: View = params.view === "custom" && !custom ? "week" : params.view;
  const p = period(view, params.offset, settings.startDate, today, custom);
  const from = p.from < settings.startDate ? settings.startDate : p.from;
  const to = p.to > today ? today : p.to;

  let prev: { from: string; to: string } | null = null;
  if (params.compare && view !== "all" && to >= from) {
    const len = daysBetween(from, to) + 1;
    const prevTo = shiftDate(from, -1);
    if (prevTo >= settings.startDate) {
      const prevFrom = shiftDate(prevTo, -(len - 1));
      prev = { from: prevFrom < settings.startDate ? settings.startDate : prevFrom, to: prevTo };
    }
  }
  const loadFrom = prev?.from ?? from;
  const db = getDb();
  const [all, weights, items, supps, checks, custom_, food] = await Promise.all([
    getDaySummaries(loadFrom, to, settings),
    getWeights(),
    getAllRoutineItems(),
    getSupplements(),
    db.select().from(s.dailyChecks).where(between(s.dailyChecks.date, loadFrom, to)),
    db.select().from(s.customDayItems).where(between(s.customDayItems.date, loadFrom, to)),
    db.select().from(s.foodEntries).where(between(s.foodEntries.date, loadFrom, to)),
  ]);

  const ticks = new Map<string, Map<number, Date>>();
  for (const c of checks) ticks.set(c.date, (ticks.get(c.date) ?? new Map()).set(c.routineItemId, c.checkedAt));
  const withSupp = (d: (typeof all)[number]): DayExt => {
    const slots = items.filter((i) => i.supplementId && !i.optional && itemAppliesOn(i, d.date));
    return { ...d, suppSlots: slots.length, suppTaken: slots.filter((i) => ticks.get(d.date)?.has(i.id)).length };
  };
  const ext = all.map(withSupp);
  const days = ext.filter((d) => d.date >= from);
  const prevDays = prev ? ext.filter((d) => d.date <= prev.to) : [];
  const scored = scoredDays(days, today);

  const kpi = kpiValues(days, weights, from, to, today);
  const prevKpi: KpiValues | null = prev ? kpiValues(prevDays, weights, prev.from, prev.to, today) : null;
  const spark = sparkSeries(days, weights);

  const targets = { kcalTarget: settings.kcalTarget, proteinTarget: settings.proteinTarget };
  const scoreOf = (ds: DayExt[]) => (ds.length ? buildReport({ days: ds, targets, avgWeight: null, prevAvgWeight: null, twoWeeksAgoAvgWeight: null }) : null);
  const report = scoreOf(scored);
  const prevReport = prevDays.length ? scoreOf(scoredDays(prevDays, today)) : null;

  // Completion per routine item and per time block.
  const stats = new Map<number, { label: string; type: ItemType; slots: number; done: number; block: TimeBlock }>();
  for (const d of scored) {
    for (const i of items.filter((i) => !i.optional && itemAppliesOn(i, d.date))) {
      const cur = stats.get(i.id) ?? { label: i.label, type: i.type, slots: 0, done: 0, block: timeBlock(i.time) };
      cur.slots += 1;
      if (ticks.get(d.date)?.has(i.id)) cur.done += 1;
      stats.set(i.id, cur);
    }
  }
  const blocks = BLOCKS.map((block) => {
    const mine = [...stats.values()].filter((x) => x.block === block);
    const slots = mine.reduce((a, x) => a + x.slots, 0);
    return { block, pct: slots ? (mine.reduce((a, x) => a + x.done, 0) / slots) * 100 : null };
  });
  const minSlots = Math.min(3, scored.length);
  const missed = [...stats.values()]
    .filter((x) => x.slots >= minSlots && x.done < x.slots)
    .map((x) => ({ label: x.label, type: x.type, pct: (x.done / x.slots) * 100 }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 5);

  const supplements = supps
    .map((sp) => {
      const mine = items.filter((i) => i.supplementId === sp.id);
      let slots = 0, taken = 0;
      for (const d of scored) {
        for (const i of mine.filter((i) => itemAppliesOn(i, d.date))) {
          slots += 1;
          if (ticks.get(d.date)?.has(i.id)) taken += 1;
        }
      }
      return { name: sp.name, slots, pct: slots ? (taken / slots) * 100 : 0, optional: mine.every((i) => i.optional) };
    })
    .filter((x) => x.slots > 0)
    .sort((a, b) => b.pct - a.pct)
    .map(({ slots: _slots, ...rest }) => rest);

  const weekday = weekdayPattern(scored);
  const insights = buildInsights({
    weekday, blocks, missed, kpi, prev: prevKpi, targets: { kcal: settings.kcalTarget, protein: settings.proteinTarget },
    days: scored, weeksSpanned: Math.ceil(days.length / 7),
  });

  // Day drill-down (capped so "All time" stays light).
  const itemById = new Map(items.map((i) => [i.id, i]));
  const startMin = settings.dayStartHour * 60;
  const planMin = (t: string) => (Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) - startMin + 1440) % 1440;
  const customBy = new Map<string, typeof custom_>();
  for (const c of custom_) customBy.set(c.date, [...(customBy.get(c.date) ?? []), c]);
  const foodBy = new Map<string, typeof food>();
  for (const f of food) foodBy.set(f.date, [...(foodBy.get(f.date) ?? []), f]);
  const details: Record<string, DayDetail> = {};
  for (const d of days.slice(-120)) {
    const dayTicks = ticks.get(d.date) ?? new Map<number, Date>();
    const extra = customBy.get(d.date) ?? [];
    const applicable = items.filter((i) => itemAppliesOn(i, d.date));
    details[d.date] = {
      date: d.date,
      pct: Math.round(adherence(d) * 100),
      done: d.done,
      total: d.total,
      ticked: [
        ...[...dayTicks].flatMap(([id, at]) => { const i = itemById.get(id); return i ? [{ label: i.label, time: istClock(at), type: i.type }] : []; }),
        ...extra.flatMap((c) => (c.checkedAt ? [{ label: c.label, time: istClock(c.checkedAt), type: c.type }] : [])),
      ].sort((a, b) => planMin(a.time) - planMin(b.time)),
      missed: [
        ...applicable.filter((i) => !i.optional && !dayTicks.has(i.id)).map((i) => ({ label: i.label, type: i.type })),
        ...extra.filter((c) => !c.checkedAt).map((c) => ({ label: c.label, type: c.type })),
      ],
      meals: (foodBy.get(d.date) ?? []).map((f) => ({ slot: f.slot, kcal: f.kcal, protein: f.proteinG, note: f.note })),
      kcal: d.kcal,
      protein: d.protein,
      weightKg: d.weightKg,
      sleep: d.bedTime && d.wakeTime ? { bed: d.bedTime, wake: d.wakeTime, hours: sleepHours(d.bedTime, d.wakeTime) } : null,
      steps: d.steps,
      waterMl: d.waterMl,
      caffeineMg: d.caffeineMg,
    };
  }

  // Activity timeline: the latest days that have anything logged.
  const timeline: TimelineDay[] = [...days].reverse().flatMap((d) => {
    const events: TimelineDay["events"] = [];
    for (const [id, at] of ticks.get(d.date) ?? []) {
      const i = itemById.get(id);
      if (i) events.push({ time: istClock(at), kind: "tick", text: i.label, type: i.type });
    }
    for (const c of customBy.get(d.date) ?? []) if (c.checkedAt) events.push({ time: istClock(c.checkedAt), kind: "tick", text: c.label, type: c.type });
    for (const f of foodBy.get(d.date) ?? []) events.push({ time: istClock(f.createdAt), kind: "food", text: `${f.slot}: ${f.kcal} kcal, ${Math.round(f.proteinG)} g protein` });
    if (d.weightKg !== null) events.push({ time: null, kind: "weight", text: `Weighed in at ${d.weightKg.toFixed(1)} kg` });
    if (d.bedTime && d.wakeTime) events.push({ time: null, kind: "sleep", text: `Slept ${d.bedTime} to ${d.wakeTime}` });
    if (d.steps !== null) events.push({ time: null, kind: "steps", text: `${d.steps.toLocaleString("en-IN")} steps` });
    const dayStart = settings.dayStartHour * 60;
    const key = (t: string | null) => (t === null ? -1 : (Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) - dayStart + 1440) % 1440);
    events.sort((a, b) => key(b.time) - key(a.time));
    return events.length ? [{ date: d.date, events }] : [];
  }).slice(0, 4);

  const reports = await getWeeklyReports(settings);
  const inView = reports.filter((r) => r.end >= from && r.start <= to);
  const scoreTrend = [...inView].reverse().map((r) => ({ label: `W${r.week}`, score: r.score }));
  const ranked = [...inView].sort((a, b) => b.score - a.score);
  const extras = view === "month"
    ? {
        best: ranked[0] ? { week: ranked[0].week, score: ranked[0].score } : null,
        worst: ranked.length > 1 ? { week: ranked.at(-1)!.week, score: ranked.at(-1)!.score } : null,
        streakRecord: await streakRecord(settings, today),
      }
    : null;

  const KPI_ORDER = ["routine", "weight", "kcal", "protein", "supplements", "workouts", "sleep", "bedSd", "steps", "water"] as const;
  return {
    view, offset: params.offset, title: p.title, from, to, hasPrev: p.hasPrev, compare: params.compare && view !== "all", comparing: !!prev, canCompare: view !== "all",
    prevTitle: prev ? `${prev.from} to ${prev.to}` : null,
    units: settings.units, goalKg: settings.goalWeightKg,
    targets: { kcal: settings.kcalTarget, protein: settings.proteinTarget, caffeine: 400 },
    sleepBand: { start: settings.sleepStart, end: settings.sleepEnd },
    kpis: KPI_ORDER.map((key) => ({ key, value: kpi[key], prev: prevKpi ? prevKpi[key] : null, spark: spark[key] })),
    weightChange: kpi.weightChange, prevWeightChange: prevKpi?.weightChange ?? null,
    score: report ? { value: report.score, grade: report.grade, metrics: report.metrics, prev: prevReport?.score ?? null } : null,
    days,
    weightPoints: weights.filter((w) => w.date >= shiftDate(from, -6) && w.date <= to).map((w) => ({ date: w.date, weightKg: w.weightKg })),
    weekday, blocks, missed, supplements, scoreTrend, insights, timeline, details, extras,
  };
}

async function streakRecord(settings: Awaited<ReturnType<typeof getSettings>>, today: string) {
  const { getStreaks } = await import("./data");
  return (await getStreaks(settings, today)).record;
}
