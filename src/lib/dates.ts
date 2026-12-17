import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

export const TZ = "Asia/Kolkata";

/** The plan day ("yyyy-MM-dd") an instant belongs to. A day starts at `dayStartHour` IST. */
export function planDate(instant: Date, dayStartHour: number): string {
  const shifted = new Date(instant.getTime() - dayStartHour * 3_600_000);
  return formatInTimeZone(shifted, TZ, "yyyy-MM-dd");
}

export const istDate = (instant: Date): string => formatInTimeZone(instant, TZ, "yyyy-MM-dd");
export const istClock = (instant: Date): string => formatInTimeZone(instant, TZ, "HH:mm");

export function toMinutes(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Minutes elapsed since the plan day began, so 01:30 sorts after 23:30. */
export function minutesIntoDay(hhmm: string, dayStartHour: number): number {
  return (toMinutes(hhmm) - dayStartHour * 60 + 1440) % 1440;
}

export function formatTime(hhmm: string): string {
  const mins = toMinutes(hhmm);
  const h = Math.floor(mins / 60);
  return `${h % 12 || 12}:${String(mins % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export const shiftDate = (date: string, days: number): string => format(addDays(parseISO(date), days), "yyyy-MM-dd");
export const daysBetween = (from: string, to: string): number => differenceInCalendarDays(parseISO(to), parseISO(from));
export const prettyDate = (date: string, pattern = "d MMM"): string => format(parseISO(date), pattern);

export function dateRange(from: string, to: string): string[] {
  const n = daysBetween(from, to);
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => shiftDate(from, i));
}

export type TimeBlock = "Morning" | "Gym" | "Afternoon" | "Evening" | "Night";
export const BLOCKS: TimeBlock[] = ["Morning", "Gym", "Afternoon", "Evening", "Night"];

export function timeBlock(hhmm: string): TimeBlock {
  const m = toMinutes(hhmm);
  if (m >= 240 && m < 690) return "Morning";
  if (m >= 690 && m < 780) return "Gym";
  if (m >= 780 && m < 1020) return "Afternoon";
  if (m >= 1020 && m < 1320) return "Evening";
  return "Night";
}

export function greeting(instant: Date): string {
  const h = Number(formatInTimeZone(instant, TZ, "H"));
  if (h >= 4 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  if (h >= 17 && h < 22) return "Good evening";
  return "Winding down";
}
