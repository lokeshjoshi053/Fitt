import { describe, expect, it } from "vitest";
import { caffeineSummary, type Intake } from "@/lib/caffeine";
import { minutesIntoDay, planDate, timeBlock } from "@/lib/dates";
import { buildReport, gradeFor, isStalled, weightFlag, type DaySummary } from "@/lib/score";
import { bedOffset, goalEta, movingAverage, sleepHours, streaks } from "@/lib/stats";

const ist = (s: string) => new Date(`${s}+05:30`);

describe("plan day boundary (10:00 AM IST)", () => {
  it("counts late night for the previous day", () => {
    expect(planDate(ist("2026-03-02T03:00:00"), 10)).toBe("2026-03-01");
    expect(planDate(ist("2026-03-02T09:59:59"), 10)).toBe("2026-03-01");
    expect(planDate(ist("2026-03-02T10:00:00"), 10)).toBe("2026-03-02");
  });
  it("handles year rollover and a custom hour", () => {
    expect(planDate(ist("2027-01-01T01:00:00"), 10)).toBe("2026-12-31");
    expect(planDate(ist("2026-03-02T01:00:00"), 0)).toBe("2026-03-02");
  });
  it("sorts after-midnight times last and assigns blocks", () => {
    expect(minutesIntoDay("01:30", 10)).toBeGreaterThan(minutesIntoDay("23:30", 10));
    expect(["10:30", "11:30", "13:30", "20:30", "01:30"].map(timeBlock)).toEqual(
      ["Morning", "Gym", "Afternoon", "Evening", "Night"],
    );
  });
});

describe("caffeine", () => {
  const spider = (time: string): Intake => ({
    supplementId: 1, name: "Black Spider 25", caffeineMg: 265, maxPerDay: 1, checkedAt: ist(time),
  });
  it("sums without alerts inside limits", () => {
    const mint: Intake = { supplementId: 2, name: "Mint", caffeineMg: 40, maxPerDay: null, checkedAt: ist("2026-03-02T16:00:00") };
    expect(caffeineSummary([spider("2026-03-02T11:00:00"), mint], 10)).toEqual({ totalMg: 305, alerts: [] });
  });
  it("flags over-limit and a double dose", () => {
    const r = caffeineSummary([spider("2026-03-02T11:00:00"), spider("2026-03-02T12:00:00")], 10);
    expect(r.totalMg).toBe(530);
    expect(r.alerts).toHaveLength(2);
  });
  it("flags late caffeine, including after midnight", () => {
    expect(caffeineSummary([spider("2026-03-02T21:00:00")], 10).alerts[0]).toContain("after 9:00 PM");
    expect(caffeineSummary([spider("2026-03-03T01:00:00")], 10).alerts).toHaveLength(1);
  });
});

describe("moving average and trend", () => {
  it("averages the trailing 7 calendar days, tolerating gaps", () => {
    const r = movingAverage([
      { date: "2026-03-01", weightKg: 90 },
      { date: "2026-03-07", weightKg: 88 },
      { date: "2026-03-08", weightKg: 86 },
    ]);
    expect(r.map((p) => p.avg)).toEqual([90, 89, 87]);
  });
  it("needs 14 days before estimating a goal date", () => {
    const pts = Array.from({ length: 20 }, (_, i) => ({ date: `2026-03-${String(i + 1).padStart(2, "0")}`, weightKg: 87 - i * 0.1 }));
    expect(goalEta(pts.slice(0, 10), 78, "2026-03-10")).toBeNull();
    expect(goalEta(pts, 78, "2026-03-20")! > "2026-04-01").toBe(true);
  });
  it("handles sleep that crosses midnight", () => {
    expect(bedOffset("03:00") - bedOffset("23:00")).toBe(240);
    expect(sleepHours("03:00", "10:30")).toBe(7.5);
    expect(sleepHours("23:30", "07:00")).toBe(7.5);
  });
  it("does not break a streak on an unfinished today", () => {
    const days = [
      { date: "2026-03-01", adherence: 1 },
      { date: "2026-03-02", adherence: 0.9 },
      { date: "2026-03-03", adherence: 0.1 },
    ];
    expect(streaks(days, "2026-03-03")).toEqual({ current: 2, record: 2 });
    expect(streaks(days, "2026-03-04")).toEqual({ current: 0, record: 2 });
  });
});

describe("weekly score", () => {
  const perfect: DaySummary = {
    date: "2026-03-01", done: 10, total: 10, workoutsDone: 2, workoutsPlanned: 2, kcal: 1850, protein: 130,
    carbs: 0, fat: 0, waterMl: 3000, steps: 8000, bedTime: "03:00", wakeTime: "10:30", weightKg: null, caffeineMg: 0,
  };
  const base = { targets: { kcalTarget: 1850, proteinTarget: 125 }, avgWeight: 86.5, prevAvgWeight: 87, twoWeeksAgoAvgWeight: 87.5 };
  it("scores a perfect week 100 / A / green", () => {
    const r = buildReport({ ...base, days: Array(7).fill(perfect) });
    expect([r.score, r.grade, r.flag, r.stall, r.fixes.length]).toEqual([100, "A", "green", false, 0]);
  });
  it("applies the weights", () => {
    const r = buildReport({ ...base, days: Array(7).fill({ ...perfect, protein: 98 }) });
    expect(r.score).toBe(80);
    expect(r.fixes[0]).toContain("Protein averaged 98 g");
  });
  it("grades, flags and detects stalls", () => {
    expect([85, 70, 55, 54].map(gradeFor)).toEqual(["A", "B", "C", "D"]);
    expect([-0.5, -0.1, -1, -1.3, 0.2].map(weightFlag)).toEqual(["green", "amber", "amber", "red", "red"]);
    expect(isStalled(85, 85.1, 85)).toBe(true);
    expect(isStalled(85, 84.5, 84)).toBe(false);
  });
});

import { buildInsights, kpiValues, weekdayPattern, type DayExt } from "@/lib/analytics";
import { period } from "@/lib/period";

describe("analytics", () => {
  const day = (date: string, done: number, extra: Partial<DayExt> = {}): DayExt => ({
    date, done, total: 10, workoutsDone: 1, workoutsPlanned: 1, kcal: 1850, protein: 100, carbs: 0, fat: 0, waterMl: 2000, steps: 5000,
    bedTime: null, wakeTime: null, weightKg: null, caffeineMg: 0, suppSlots: 4, suppTaken: 2, ...extra,
  });
  it("averages finished days and ignores an unfinished today", () => {
    const days = [day("2026-03-01", 10), day("2026-03-02", 6), day("2026-03-03", 0)];
    const k = kpiValues(days, [], "2026-03-01", "2026-03-03", "2026-03-03");
    expect(k.routine).toBe(80);
    expect(k.supplements).toBe(50);
    expect(k.workouts).toBe(3);
  });
  it("groups adherence by weekday (Mon first)", () => {
    const p = weekdayPattern([day("2026-03-02", 10), day("2026-03-09", 8), day("2026-03-03", 5)]);
    expect(p[0]).toEqual({ label: "Mon", pct: 90, n: 2 });
    expect(p[1]!.pct).toBe(50);
    expect(p[2]!.pct).toBeNull();
  });
  it("writes insights only from real signals", () => {
    const days = [day("2026-03-02", 10), day("2026-03-03", 5), day("2026-03-04", 9)];
    const kpi = kpiValues(days, [], "2026-03-02", "2026-03-04", "2026-03-10");
    const out = buildInsights({ weekday: weekdayPattern(days), blocks: [{ block: "Night", pct: 40 }], missed: [{ label: "Lights out", pct: 33 }], kpi, prev: null, targets: { kcal: 1850, protein: 125 }, days, weeksSpanned: 1 });
    expect(out.map((o) => o.title)).toContain("Night slips most");
    expect(out.find((o) => o.title === "Protein falls short")).toBeTruthy();
    expect(buildInsights({ weekday: weekdayPattern([]), blocks: [], missed: [], kpi: kpiValues([], [], "2026-03-01", "2026-03-01", "2026-03-02"), prev: null, targets: { kcal: 1850, protein: 125 }, days: [], weeksSpanned: 0 })).toEqual([]);
  });
  it("builds rolling and custom periods", () => {
    expect(period("30d", 0, "2026-01-01", "2026-03-31")).toMatchObject({ from: "2026-03-02", to: "2026-03-31" });
    expect(period("30d", -1, "2026-01-01", "2026-03-31")).toMatchObject({ from: "2026-01-31", to: "2026-03-01" });
    expect(period("custom", 0, "2026-01-01", "2026-03-31", { from: "2026-02-01", to: "2026-02-10" }).from).toBe("2026-02-01");
  });
});
