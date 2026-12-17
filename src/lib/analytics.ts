import { shiftDate } from "./dates";
import type { DaySummary } from "./score";
import { adherence } from "./score";
import { averageAt, bedOffset, mean, movingAverage, sleepHours, stdDev, type WeightPoint } from "./stats";

export type DayExt = DaySummary & { suppSlots: number; suppTaken: number };
export const KPI_KEYS = ["weight", "kcal", "protein", "routine", "supplements", "workouts", "sleep", "bedSd", "steps", "water"] as const;
export type KpiKey = (typeof KPI_KEYS)[number];
export type KpiValues = Record<KpiKey, number | null> & { weightChange: number | null };

const present = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);

/** Today is unfinished and would drag averages down, so it's left out when other days exist. */
export const scoredDays = <T extends { date: string }>(days: T[], today: string): T[] => {
  const finished = days.filter((d) => d.date < today);
  return finished.length ? finished : days;
};

export function kpiValues(days: DayExt[], weights: WeightPoint[], from: string, to: string, today: string): KpiValues {
  const scored = scoredDays(days, today);
  const inRange = weights.filter((w) => w.date >= from && w.date <= to);
  const endAvg = inRange.length ? averageAt(weights, inRange.at(-1)!.date) : null;
  const startAvg = averageAt(weights, shiftDate(from, -1)) ?? inRange[0]?.weightKg ?? null;
  const slots = scored.reduce((a, d) => a + d.suppSlots, 0);
  const beds = days.flatMap((d) => (d.bedTime ? [bedOffset(d.bedTime)] : []));
  return {
    weight: mean(inRange.map((w) => w.weightKg)),
    weightChange: endAvg !== null && startAvg !== null ? endAvg - startAvg : null,
    kcal: mean(present(scored.map((d) => d.kcal))),
    protein: mean(present(scored.map((d) => d.protein))),
    routine: scored.length ? mean(scored.map(adherence))! * 100 : null,
    supplements: slots ? (scored.reduce((a, d) => a + d.suppTaken, 0) / slots) * 100 : null,
    workouts: days.reduce((a, d) => a + d.workoutsDone, 0),
    sleep: mean(present(days.map((d) => (d.bedTime && d.wakeTime ? sleepHours(d.bedTime, d.wakeTime) : null)))),
    bedSd: beds.length >= 2 ? stdDev(beds) : null,
    steps: mean(present(scored.map((d) => d.steps))),
    water: mean(scored.map((d) => d.waterMl / 1000)),
  };
}

/** One value per day for each KPI, null where nothing was logged. Feeds the sparklines. */
export function sparkSeries(days: DayExt[], weights: WeightPoint[]): Record<KpiKey, (number | null)[]> {
  const avg = new Map(movingAverage(weights).map((w) => [w.date, w.avg]));
  return {
    weight: days.map((d) => avg.get(d.date) ?? null),
    kcal: days.map((d) => d.kcal),
    protein: days.map((d) => d.protein),
    routine: days.map((d) => adherence(d) * 100),
    supplements: days.map((d) => (d.suppSlots ? (d.suppTaken / d.suppSlots) * 100 : null)),
    workouts: days.map((d) => d.workoutsDone),
    sleep: days.map((d) => (d.bedTime && d.wakeTime ? sleepHours(d.bedTime, d.wakeTime) : null)),
    bedSd: days.map((d) => (d.bedTime ? bedOffset(d.bedTime) : null)),
    steps: days.map((d) => d.steps),
    water: days.map((d) => d.waterMl / 1000),
  };
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const weekdayOf = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export function weekdayPattern(days: DaySummary[]) {
  return WEEKDAYS.map((label, i) => {
    const mine = days.filter((d) => weekdayOf(d.date) === i);
    return { label, pct: mine.length ? Math.round(mean(mine.map(adherence))! * 100) : null, n: mine.length };
  });
}

export type Insight = { tone: "good" | "warn" | "info"; title: string; body: string };

export function buildInsights(i: {
  weekday: ReturnType<typeof weekdayPattern>;
  blocks: { block: string; pct: number | null }[];
  missed: { label: string; pct: number }[];
  kpi: KpiValues;
  prev: KpiValues | null;
  targets: { kcal: number; protein: number };
  days: DaySummary[];
  weeksSpanned: number;
}): Insight[] {
  const out: Insight[] = [];
  const wd = i.weekday.filter((w) => w.pct !== null && w.n >= 2) as { label: string; pct: number; n: number }[];
  if (wd.length >= 3) {
    const best = wd.reduce((a, b) => (b.pct > a.pct ? b : a));
    const worst = wd.reduce((a, b) => (b.pct < a.pct ? b : a));
    if (best.pct - worst.pct >= 10) {
      out.push({ tone: "info", title: `${best.label} is your strongest day`, body: `${best.pct}% of the routine on ${best.label}s, against ${worst.pct}% on ${worst.label}s. Plan around ${worst.label}.` });
    }
  }
  const blocks = i.blocks.filter((b) => b.pct !== null) as { block: string; pct: number }[];
  if (blocks.length) {
    const weakest = blocks.reduce((a, b) => (b.pct < a.pct ? b : a));
    if (weakest.pct < 85) out.push({ tone: "warn", title: `${weakest.block} slips most`, body: `Only ${Math.round(weakest.pct)}% of ${weakest.block.toLowerCase()} items get done.` });
  }
  if (i.missed[0] && i.missed[0].pct < 70) {
    out.push({ tone: "warn", title: "Most skipped item", body: `"${i.missed[0].label}" was done ${Math.round(i.missed[0].pct)}% of the time. Move it, shrink it or drop it.` });
  }
  const withFood = i.days.filter((d) => d.kcal !== null);
  if (withFood.length >= 3) {
    const hit = withFood.filter((d) => (d.protein ?? 0) >= i.targets.protein).length;
    const inKcal = withFood.filter((d) => Math.abs(d.kcal! - i.targets.kcal) <= i.targets.kcal * 0.1).length;
    out.push(
      hit / withFood.length >= 0.7
        ? { tone: "good", title: "Protein is on target", body: `You reached ${i.targets.protein} g on ${hit} of ${withFood.length} logged days.` }
        : { tone: "warn", title: "Protein falls short", body: `${hit} of ${withFood.length} logged days reached ${i.targets.protein} g (average ${Math.round(i.kpi.protein ?? 0)} g). Add whey or paneer.` },
    );
    out.push({ tone: inKcal / withFood.length >= 0.6 ? "good" : "info", title: "Calorie accuracy", body: `${inKcal} of ${withFood.length} days landed within 10% of ${i.targets.kcal} kcal.` });
  }
  if (i.kpi.bedSd !== null) {
    out.push(
      i.kpi.bedSd <= 30
        ? { tone: "good", title: "Steady bedtime", body: `Bedtime varied by only ±${Math.round(i.kpi.bedSd)} min.` }
        : { tone: "warn", title: "Bedtime drifts", body: `Bedtime varied by ±${Math.round(i.kpi.bedSd)} min. A fixed wind-down time helps most.` },
    );
  }
  const over = i.days.filter((d) => d.caffeineMg > 400).length;
  if (over > 0) out.push({ tone: "warn", title: "Caffeine over the limit", body: `${over} day${over > 1 ? "s" : ""} went above 400 mg.` });
  if (i.kpi.weightChange !== null && i.days.length >= 5) {
    const perWeek = (i.kpi.weightChange / i.days.length) * 7;
    out.push({ tone: perWeek <= -0.2 && perWeek >= -1.2 ? "good" : "info", title: "Weight pace", body: `Trend is ${perWeek > 0 ? "+" : "−"}${Math.abs(perWeek).toFixed(2)} kg a week. The healthy range is −0.3 to −0.8.` });
  }
  if (i.prev && i.kpi.routine !== null && i.prev.routine !== null && Math.abs(i.kpi.routine - i.prev.routine) >= 3) {
    const d = i.kpi.routine - i.prev.routine;
    out.push({ tone: d > 0 ? "good" : "warn", title: d > 0 ? "Routine is improving" : "Routine dipped", body: `${Math.abs(Math.round(d))} points ${d > 0 ? "higher" : "lower"} than the previous period.` });
  }
  return out.slice(0, 6);
}
