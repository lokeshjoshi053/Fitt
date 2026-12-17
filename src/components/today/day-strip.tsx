"use client";

import { BLOCKS, toMinutes } from "@/lib/dates";
import { cn } from "@/lib/cn";

export type StripItem = { key: string; label: string; min: number; color: string; done: boolean; overdue: boolean };

const BLOCK_START: Record<string, string> = { Morning: "04:00", Gym: "11:30", Afternoon: "13:00", Evening: "17:00", Night: "22:00" };

/** The whole plan day on one line: each routine item is a dot, the bright line is now. */
export function DayStrip({ items, nowMin, dayStartHour, onPick }: {
  items: StripItem[]; nowMin: number | null; dayStartHour: number; onPick: (key: string) => void;
}) {
  const pos = (min: number) => `${(min / 1440) * 100}%`;
  const rank = new Map<number, number>();
  const placed = items.map((i) => {
    const row = rank.get(i.min) ?? 0;
    rank.set(i.min, row + 1);
    return { ...i, row };
  });
  const done = items.filter((i) => i.done).length;
  // Block labels, skipping any that would sit on top of the previous one.
  const labels: { text: string; min: number }[] = [{ text: `${dayStartHour % 12 || 12}${dayStartHour < 12 ? "a" : "p"}`, min: 0 }];
  for (const b of BLOCKS.slice(1)) {
    const min = (toMinutes(BLOCK_START[b]!) - dayStartHour * 60 + 1440) % 1440;
    if (min - labels.at(-1)!.min >= 190 && min < 1300) labels.push({ text: b, min });
  }
  return (
    <div role="group" aria-label={`Day timeline, ${done} of ${items.length} done`}>
      <div className="relative h-14">
        <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
        <div className="absolute inset-y-0 w-px bg-border" style={{ left: "0%" }} />
        {nowMin !== null && (
          <div className="absolute inset-y-0 w-0.5 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]" style={{ left: pos(nowMin) }}>
            <span className="eyebrow absolute -top-0.5 left-1.5 !text-accent">now</span>
          </div>
        )}
        {placed.map((i) => (
          <button
            key={i.key}
            type="button"
            onClick={() => onPick(i.key)}
            title={i.label}
            aria-label={`${i.label}: ${i.done ? "done" : i.overdue ? "overdue" : "pending"}`}
            className="group absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center"
            style={{ left: pos(i.min), top: `calc(50% + ${(i.row - 0.5 * 0) * 11 - 5}px)` }}
          >
            <span
              className={cn("block size-2.5 rounded-full border-2 transition-transform group-hover:scale-150", i.overdue && !i.done && "border-warn")}
              style={{
                borderColor: i.done ? i.color : i.overdue ? undefined : "var(--muted)",
                background: i.done ? i.color : "transparent",
              }}
            />
          </button>
        ))}
      </div>
      <div className="relative mt-1 h-4">
        {labels.map((l) => (
          <span key={l.text} className={cn("eyebrow absolute", l.min > 0 && "-translate-x-1/2")} style={{ left: pos(l.min) }}>{l.text}</span>
        ))}
      </div>
    </div>
  );
}
