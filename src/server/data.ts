import "server-only";
import { and, asc, between, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { getDb, schema } from "@/db";
import { caffeineSummary, type Intake } from "@/lib/caffeine";
import { dateRange, daysBetween, planDate, shiftDate } from "@/lib/dates";
import { adherence, buildReport, type DaySummary, type ReportPayload } from "@/lib/score";
import { averageAt, streaks } from "@/lib/stats";

const s = schema;
export type Settings = typeof s.settings.$inferSelect;
export type RoutineItem = typeof s.routineItems.$inferSelect;
export type Supplement = typeof s.supplements.$inferSelect;
export type FoodEntry = typeof s.foodEntries.$inferSelect;
export type Favourite = typeof s.favouriteMeals.$inferSelect;
export type Weight = typeof s.weights.$inferSelect;

export const getSettings = cache(async (): Promise<Settings> => {
  const db = getDb();
  const [row] = await db.select().from(s.settings).where(eq(s.settings.id, 1));
  if (row) return row;
  await db.insert(s.settings).values({ id: 1, startDate: planDate(new Date(), 10) }).onConflictDoNothing();
  return (await db.select().from(s.settings).where(eq(s.settings.id, 1)))[0]!;
});

export const todayFor = (settings: Settings) => planDate(new Date(), settings.dayStartHour);

export const getSupplements = cache(() => getDb().select().from(s.supplements).orderBy(asc(s.supplements.name)));
export const getAllRoutineItems = cache(() =>
  getDb().select().from(s.routineItems).orderBy(asc(s.routineItems.sortOrder), asc(s.routineItems.id)),
);
export const getWeights = cache(() => getDb().select().from(s.weights).orderBy(asc(s.weights.date)));

export const itemAppliesOn = (i: RoutineItem, date: string) =>
  i.active && i.addedOn <= date && (i.removedOn === null || date < i.removedOn);

export function waterInLabel(label: string): number {
  const m = /(\d+(?:\.\d+)?)\s*(ml|l)\b/i.exec(label);
  if (!m) return 0;
  return Math.round(Number(m[1]) * (m[2]!.toLowerCase() === "l" ? 1000 : 1));
}

/** One summary per plan day in [from, to]. The single source for Today, Progress, reports and CSV. */
export async function getDaySummaries(from: string, to: string, settings: Settings): Promise<DaySummary[]> {
  if (to < from) return [];
  const db = getDb();
  const [items, supps, checks, custom, food, metrics, weights] = await Promise.all([
    getAllRoutineItems(),
    getSupplements(),
    db.select().from(s.dailyChecks).where(between(s.dailyChecks.date, from, to)),
    db.select().from(s.customDayItems).where(between(s.customDayItems.date, from, to)),
    db.select().from(s.foodEntries).where(between(s.foodEntries.date, from, to)),
    db.select().from(s.dailyMetrics).where(between(s.dailyMetrics.date, from, to)),
    getWeights(),
  ]);
  const suppById = new Map(supps.map((x) => [x.id, x]));
  const group = <T extends { date: string }>(rows: T[]) => {
    const m = new Map<string, T[]>();
    for (const r of rows) m.set(r.date, [...(m.get(r.date) ?? []), r]);
    return m;
  };
  const checksBy = group(checks);
  const customBy = group(custom);
  const foodBy = group(food);
  const metricBy = new Map(metrics.map((m) => [m.date, m]));
  const weightBy = new Map(weights.map((w) => [w.date, w.weightKg]));

  return dateRange(from, to).map((date) => {
    const applicable = items.filter((i) => itemAppliesOn(i, date));
    const ticked = new Map((checksBy.get(date) ?? []).map((c) => [c.routineItemId, c.checkedAt]));
    const extra = customBy.get(date) ?? [];
    const required = applicable.filter((i) => !i.optional);
    const workouts = [...applicable.filter((i) => i.type === "workout" && !i.optional), ...extra.filter((c) => c.type === "workout")];
    const intakes: Intake[] = [];
    const addIntake = (supplementId: number | null, at: Date | null | undefined) => {
      const supp = supplementId ? suppById.get(supplementId) : undefined;
      if (supp && at) {
        intakes.push({ supplementId: supp.id, name: supp.name, caffeineMg: supp.caffeineMg, maxPerDay: supp.maxPerDay, checkedAt: at });
      }
    };
    // Items removed later still count toward what was actually taken that day.
    for (const item of items) addIntake(item.supplementId, ticked.get(item.id));
    for (const c of extra) addIntake(c.supplementId, c.checkedAt);

    const m = metricBy.get(date);
    const meals = foodBy.get(date);
    const sum = (k: "kcal" | "proteinG" | "carbsG" | "fatG") => (meals ? meals.reduce((a, e) => a + e[k], 0) : null);
    return {
      date,
      done: required.filter((i) => ticked.has(i.id)).length + extra.filter((c) => c.checkedAt).length,
      total: required.length + extra.length,
      workoutsDone: workouts.filter((w) => ("addedOn" in w ? ticked.has(w.id) : w.checkedAt)).length,
      workoutsPlanned: workouts.length,
      kcal: sum("kcal"),
      protein: sum("proteinG"),
      carbs: sum("carbsG"),
      fat: sum("fatG"),
      waterMl:
        (m?.waterMl ?? 0) +
        applicable.filter((i) => i.type === "water" && ticked.has(i.id)).reduce((a, i) => a + waterInLabel(i.label), 0),
      steps: m?.steps ?? null,
      bedTime: m?.bedTime ?? null,
      wakeTime: m?.wakeTime ?? null,
      weightKg: weightBy.get(date) ?? null,
      caffeineMg: caffeineSummary(intakes, settings.dayStartHour).totalMg,
    };
  });
}

export async function getStreaks(settings: Settings, today: string) {
  const from = settings.startDate <= today ? settings.startDate : today;
  const days = await getDaySummaries(from, today, settings);
  return streaks(days.map((d) => ({ date: d.date, adherence: adherence(d) })), today);
}

export async function getToday() {
  const settings = await getSettings();
  const today = todayFor(settings);
  const db = getDb();
  const [items, supps, checks, custom, [summary], streak, weights] = await Promise.all([
    getAllRoutineItems(),
    getSupplements(),
    db.select().from(s.dailyChecks).where(eq(s.dailyChecks.date, today)),
    db.select().from(s.customDayItems).where(eq(s.customDayItems.date, today)).orderBy(asc(s.customDayItems.id)),
    getDaySummaries(today, today, settings),
    getStreaks(settings, today),
    getWeights(),
  ]);
  const [metric] = await db.select().from(s.dailyMetrics).where(eq(s.dailyMetrics.date, today));
  return {
    settings,
    today,
    dayNumber: daysBetween(settings.startDate, today) + 1,
    streak: streak.current,
    items: items.filter((i) => itemAppliesOn(i, today)),
    // All items, so caffeine from an item removed today still counts.
    allItems: items,
    supplements: supps,
    checks,
    custom,
    summary: summary!,
    manualWaterMl: metric?.waterMl ?? 0,
    lastWeightKg: weights.at(-1)?.weightKg ?? settings.startWeightKg,
  };
}

// ---------- Reports ----------

export type StoredReport = ReportPayload & { week: number };

/** Creates any missing reports for completed plan weeks, then returns them newest first. */
export async function getWeeklyReports(settings: Settings): Promise<StoredReport[]> {
  const db = getDb();
  const today = todayFor(settings);
  const completed = Math.max(0, Math.floor(daysBetween(settings.startDate, today) / 7));
  const existing = await db.select({ weekStart: s.weeklyReports.weekStart }).from(s.weeklyReports);
  const have = new Set(existing.map((r) => r.weekStart));
  const starts = Array.from({ length: completed }, (_, i) => shiftDate(settings.startDate, i * 7));
  const missing = starts.filter((w) => !have.has(w));

  if (missing.length > 0) {
    const days = await getDaySummaries(missing[0]!, shiftDate(settings.startDate, completed * 7 - 1), settings);
    const weights = await getWeights();
    for (const start of missing) {
      const offset = daysBetween(missing[0]!, start);
      const end = shiftDate(start, 6);
      const report = buildReport({
        days: days.slice(offset, offset + 7),
        targets: settings,
        avgWeight: averageAt(weights, end),
        prevAvgWeight: averageAt(weights, shiftDate(end, -7)),
        twoWeeksAgoAvgWeight: averageAt(weights, shiftDate(end, -14)),
      });
      await db
        .insert(s.weeklyReports)
        .values({ weekStart: start, score: report.score, grade: report.grade, payload: report })
        .onConflictDoNothing();
    }
  }
  if (starts.length === 0) return [];
  const rows = await db
    .select()
    .from(s.weeklyReports)
    .where(inArray(s.weeklyReports.weekStart, starts))
    .orderBy(desc(s.weeklyReports.weekStart));
  return rows.map((r) => ({ ...(r.payload as ReportPayload), week: daysBetween(settings.startDate, r.weekStart) / 7 + 1 }));
}

export type MonthlyReport = ReportPayload & { month: string };

/** Completed calendar months, newest first. Computed on demand. */
export async function getMonthlyReports(settings: Settings): Promise<MonthlyReport[]> {
  const today = todayFor(settings);
  const thisMonthStart = `${today.slice(0, 7)}-01`;
  const lastEnd = shiftDate(thisMonthStart, -1);
  if (lastEnd < settings.startDate) return [];
  const days = await getDaySummaries(settings.startDate, lastEnd, settings);
  const weights = await getWeights();
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  return months
    .map((month) => {
      const inMonth = days.filter((d) => d.date.startsWith(month));
      const start = inMonth[0]!.date;
      const end = inMonth.at(-1)!.date;
      return {
        month,
        ...buildReport({
          days: inMonth,
          targets: settings,
          avgWeight: averageAt(weights, end),
          prevAvgWeight: averageAt(weights, shiftDate(start, -1)) ?? averageAt(weights, shiftDate(start, 6)),
          twoWeeksAgoAvgWeight: null,
        }),
      };
    })
    .reverse();
}

export async function getFoodDay(date: string) {
  const db = getDb();
  const [entries, favourites] = await Promise.all([
    db.select().from(s.foodEntries).where(and(eq(s.foodEntries.date, date))).orderBy(asc(s.foodEntries.createdAt)),
    db.select().from(s.favouriteMeals).orderBy(asc(s.favouriteMeals.name)),
  ]);
  return { entries, favourites };
}
