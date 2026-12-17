import { dateRange, daysBetween, shiftDate, toMinutes } from "./dates";

export const mean = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function stdDev(xs: number[]): number | null {
  const m = mean(xs);
  if (m === null || xs.length < 2) return null;
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length);
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

export type WeightPoint = { date: string; weightKg: number };

/** Average of all weigh-ins in the `window` calendar days ending on `date`. */
export function averageAt(points: WeightPoint[], date: string, window = 7): number | null {
  const from = shiftDate(date, -(window - 1));
  return mean(points.filter((p) => p.date >= from && p.date <= date).map((p) => p.weightKg));
}

export function movingAverage(points: WeightPoint[], window = 7) {
  return [...points]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((p) => ({ ...p, avg: averageAt(points, p.date, window) as number }));
}

/**
 * Least-squares trend over the last 28 days. Returns null until there are 14 days of data
 * or while weight is not falling.
 */
export function goalEta(points: WeightPoint[], goalKg: number, today: string): string | null {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last || daysBetween(first.date, last.date) < 13) return null;
  const recent = sorted.filter((p) => daysBetween(p.date, last.date) < 28);
  if (recent.length < 4) return null;
  const xs = recent.map((p) => daysBetween(recent[0]!.date, p.date));
  const mx = mean(xs)!;
  const my = mean(recent.map((p) => p.weightKg))!;
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (den === 0) return null;
  const slope = recent.reduce((a, p, i) => a + (xs[i]! - mx) * (p.weightKg - my), 0) / den;
  const current = averageAt(sorted, today) ?? last.weightKg;
  if (current <= goalKg) return today;
  if (slope > -0.005) return null;
  const days = Math.ceil((current - goalKg) / -slope);
  return days > 1500 ? null : shiftDate(today, days);
}

/** Bed time as minutes after noon, so 23:00 and 03:00 compare correctly. */
export const bedOffset = (hhmm: string) => (toMinutes(hhmm) - 720 + 1440) % 1440;
export const sleepHours = (bed: string, wake: string) => ((toMinutes(wake) - toMinutes(bed) + 1440) % 1440) / 60;

export const STREAK_THRESHOLD = 0.8;

/** Streaks of days at ≥80% routine. An unfinished today never breaks the current streak. */
export function streaks(days: { date: string; adherence: number }[], today: string) {
  const byDate = new Map(days.map((d) => [d.date, d.adherence]));
  const first = days.map((d) => d.date).sort()[0];
  let record = 0;
  let run = 0;
  for (const date of first ? dateRange(first, today) : []) {
    const hit = (byDate.get(date) ?? 0) >= STREAK_THRESHOLD;
    if (hit) run += 1;
    else if (date !== today) run = 0;
    record = Math.max(record, run);
  }
  return { current: run, record };
}
