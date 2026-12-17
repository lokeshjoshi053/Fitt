import { bedOffset, mean, stdDev } from "./stats";

export type DaySummary = {
  date: string;
  done: number;
  total: number;
  workoutsDone: number;
  workoutsPlanned: number;
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  waterMl: number;
  steps: number | null;
  bedTime: string | null;
  wakeTime: string | null;
  weightKg: number | null;
  caffeineMg: number;
};

export type Targets = { kcalTarget: number; proteinTarget: number };
export type MetricKey = "routine" | "calories" | "protein" | "workouts" | "sleep";

export const WEIGHTS: Record<MetricKey, number> = {
  routine: 0.3, calories: 0.2, protein: 0.2, workouts: 0.15, sleep: 0.15,
};

export type Grade = "A" | "B" | "C" | "D";
export type Flag = "green" | "amber" | "red" | null;

export type ReportPayload = {
  start: string;
  end: string;
  score: number;
  grade: Grade;
  metrics: Record<MetricKey, number>;
  avgKcal: number | null;
  avgProtein: number | null;
  bedStdDevMin: number | null;
  avgWeight: number | null;
  weightChange: number | null;
  flag: Flag;
  wins: string[];
  fixes: string[];
  stall: boolean;
};

export const gradeFor = (score: number): Grade => (score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : "D");

export function weightFlag(change: number | null): Flag {
  if (change === null) return null;
  const c = Math.round(change * 100) / 100;
  if (c > 0 || c < -1.2) return "red";
  if (c <= -0.3 && c >= -0.8) return "green";
  return "amber";
}

export const adherence = (d: Pick<DaySummary, "done" | "total">) => (d.total ? d.done / d.total : 0);

/** 1 at ≤30 min bedtime standard deviation, 0 at ≥120 min. Needs 3 nights. */
export function sleepConsistency(days: DaySummary[]): { score: number; sd: number | null } {
  const beds = days.flatMap((d) => (d.bedTime ? [bedOffset(d.bedTime)] : []));
  const sd = beds.length >= 3 ? stdDev(beds) : null;
  return { sd, score: sd === null ? 0 : Math.min(1, Math.max(0, (120 - sd) / 90)) };
}

/** True when the 7-day average has not dropped during either of the last two weeks. */
export function isStalled(twoWeeksAgo: number | null, lastWeek: number | null, thisWeek: number | null): boolean {
  if (twoWeeksAgo === null || lastWeek === null || thisWeek === null) return false;
  const floor = twoWeeksAgo - 0.05;
  return lastWeek >= floor && thisWeek >= floor;
}

function sentence(key: MetricKey, good: boolean, r: Omit<ReportPayload, "wins" | "fixes">, t: Targets): string {
  const pct = Math.round(r.metrics[key] * 100);
  switch (key) {
    case "routine":
      return good
        ? `You completed ${pct}% of your routine.`
        : `Routine was ${pct}% done. Pick the two items you miss most and set a phone alarm for them.`;
    case "calories":
      if (good) return `Calories were within 10% of ${t.kcalTarget} on ${pct}% of days.`;
      if (r.avgKcal === null) return "No food was logged. Log every meal so calories can be judged.";
      return `Calories were on target on ${pct}% of days (average ${Math.round(r.avgKcal)}). ${
        r.avgKcal > t.kcalTarget ? "Measure oil and trim the evening snack." : "Log every meal, and don't skip any."
      }`;
    case "protein":
      if (good) return `Protein target hit on ${pct}% of days.`;
      if (r.avgProtein === null) return "No protein logged. Add it with each food entry.";
      return `Protein averaged ${Math.round(r.avgProtein)} g. Add a second scoop of whey or 100 g paneer.`;
    case "workouts":
      return good
        ? `${pct}% of planned workouts done.`
        : `Only ${pct}% of workouts done. A 20-minute session still counts, so don't skip the day.`;
    case "sleep":
      if (good) return `Bedtime was steady (±${Math.round(r.bedStdDevMin ?? 0)} min).`;
      return r.bedStdDevMin === null
        ? "Log sleep at least 3 nights a week."
        : `Bedtime varied by ±${Math.round(r.bedStdDevMin)} min. Start winding down at 1:30 AM every night.`;
  }
}

export function buildReport(input: {
  days: DaySummary[];
  targets: Targets;
  avgWeight: number | null;
  prevAvgWeight: number | null;
  twoWeeksAgoAvgWeight: number | null;
}): ReportPayload {
  const { days, targets, avgWeight, prevAvgWeight, twoWeeksAgoAvgWeight } = input;
  const n = days.length || 1;
  const kcals = days.flatMap((d) => (d.kcal === null ? [] : [d.kcal]));
  const proteins = days.flatMap((d) => (d.protein === null ? [] : [d.protein]));
  const planned = days.reduce((a, d) => a + d.workoutsPlanned, 0);
  const sleep = sleepConsistency(days);
  const metrics: Record<MetricKey, number> = {
    routine: mean(days.map(adherence)) ?? 0,
    calories: kcals.filter((k) => Math.abs(k - targets.kcalTarget) <= targets.kcalTarget * 0.1).length / n,
    protein: proteins.filter((p) => p >= targets.proteinTarget).length / n,
    workouts: planned ? Math.min(1, days.reduce((a, d) => a + d.workoutsDone, 0) / planned) : 0,
    sleep: sleep.score,
  };
  const keys = Object.keys(WEIGHTS) as MetricKey[];
  const score = Math.round(keys.reduce((a, k) => a + metrics[k] * WEIGHTS[k], 0) * 100);
  const weightChange = avgWeight !== null && prevAvgWeight !== null ? avgWeight - prevAvgWeight : null;
  const base = {
    start: days[0]?.date ?? "",
    end: days.at(-1)?.date ?? "",
    score,
    grade: gradeFor(score),
    metrics,
    avgKcal: mean(kcals),
    avgProtein: mean(proteins),
    bedStdDevMin: sleep.sd,
    avgWeight,
    weightChange,
    flag: weightFlag(weightChange),
    stall: isStalled(twoWeeksAgoAvgWeight, prevAvgWeight, avgWeight),
  };
  const ranked = [...keys].sort((a, b) => metrics[b] - metrics[a]);
  return {
    ...base,
    wins: ranked.slice(0, 3).filter((k) => metrics[k] >= 0.5).map((k) => sentence(k, true, base, targets)),
    fixes: ranked.slice(-2).reverse().filter((k) => metrics[k] < 0.9).map((k) => sentence(k, false, base, targets)),
  };
}
