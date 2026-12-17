import { addMonths, endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import { daysBetween, prettyDate, shiftDate } from "./dates";

export type View = "week" | "month" | "30d" | "90d" | "all" | "custom";
export const VIEWS: { id: View; label: string }[] = [
  { id: "week", label: "Week" }, { id: "month", label: "Month" }, { id: "30d", label: "30D" },
  { id: "90d", label: "90D" }, { id: "all", label: "All" },
];

/** Weeks are plan weeks (7 days from the start date), matching the weekly reports. */
export function period(view: View, offset: number, startDate: string, today: string, custom?: { from: string; to: string }) {
  if (view === "all") {
    return { from: startDate <= today ? startDate : today, to: today, title: "All time", hasPrev: false };
  }
  if (view === "custom" && custom) {
    return { from: custom.from, to: custom.to, title: `${prettyDate(custom.from, "d MMM yyyy")} – ${prettyDate(custom.to, "d MMM yyyy")}`, hasPrev: false };
  }
  if (view === "30d" || view === "90d") {
    const n = view === "30d" ? 30 : 90;
    const to = shiftDate(today, offset * n);
    const from = shiftDate(to, -(n - 1));
    return { from, to, title: `Last ${n} days${offset ? ` · ${prettyDate(from)} – ${prettyDate(to)}` : ""}`, hasPrev: from > startDate };
  }
  if (view === "month") {
    const month = addMonths(parseISO(today), offset);
    const first = format(startOfMonth(month), "yyyy-MM-dd");
    return { from: first, to: format(endOfMonth(month), "yyyy-MM-dd"), title: format(month, "MMMM yyyy"), hasPrev: first > startDate };
  }
  const index = Math.floor(daysBetween(startDate, today) / 7) + offset;
  const from = shiftDate(startDate, index * 7);
  const to = shiftDate(from, 6);
  return { from, to, title: `Week ${index + 1} · ${prettyDate(from)} – ${prettyDate(to)}`, hasPrev: index > 0 };
}
