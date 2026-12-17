"use client";

import { cn } from "@/lib/cn";
import { dateRange, prettyDate } from "@/lib/dates";
import { adherence, type DaySummary } from "@/lib/score";

/** Columns are weeks, rows Monday to Sunday. Each cell opens that day. */
export function Heatmap({ days, from, to, selected, onPick }: {
  days: DaySummary[]; from: string; to: string; selected: string | null; onPick: (date: string) => void;
}) {
  const lead = (new Date(`${from}T00:00:00Z`).getUTCDay() + 6) % 7;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const cells = dateRange(from, to);
  const size = cells.length > 120 ? "size-3" : cells.length > 60 ? "size-4" : cells.length > 21 ? "size-6" : "size-8";
  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
          {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} className={size} aria-hidden />)}
          {cells.map((date) => {
            const d = byDate.get(date);
            const pct = d ? Math.round(adherence(d) * 100) : null;
            const text = `${prettyDate(date, "EEE d MMM")}: ${pct === null ? "no data" : `${pct}% done`}`;
            return (
              <button
                key={date} type="button" disabled={!d} onClick={() => onPick(date)} title={text} aria-label={text}
                className={cn("rounded-[5px] transition-transform enabled:hover:scale-125 enabled:hover:ring-2 enabled:hover:ring-fg/40", size, selected === date && "ring-2 ring-fg")}
                style={{ background: pct ? `color-mix(in srgb, var(--accent) ${18 + pct * 0.82}%, var(--track))` : "var(--track)" }}
              />
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted">
        <span>Less</span>
        {[0, 25, 50, 75, 100].map((p) => <span key={p} className="size-3 rounded-[4px]" style={{ background: p ? `color-mix(in srgb, var(--accent) ${18 + p * 0.82}%, var(--track))` : "var(--track)" }} />)}
        <span>More</span>
        <span className="ml-auto hidden sm:inline">Tap a day to open it</span>
      </div>
    </div>
  );
}
