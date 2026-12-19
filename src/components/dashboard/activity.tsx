"use client";

import { Footprints, Moon, Scale, Utensils } from "lucide-react";
import { motion } from "motion/react";
import { tint, TYPE_META } from "@/lib/colors";
import { formatTime, prettyDate } from "@/lib/dates";
import type { Insight } from "@/lib/analytics";
import type { TimelineDay } from "@/server/analytics";

export function ActivityTimeline({ days }: { days: TimelineDay[] }) {
  return (
    <ol className="space-y-6">
      {days.map((d) => (
        <li key={d.date}>
          <p className="eyebrow mb-3">{prettyDate(d.date, "EEEE d MMM")}</p>
          <ul className="relative space-y-3 border-l border-border pl-5">
            {d.events.slice(0, 8).map((e, i) => {
              const Icon = e.kind === "tick" ? TYPE_META[e.type!].icon : e.kind === "food" ? Utensils : e.kind === "weight" ? Scale : e.kind === "sleep" ? Moon : Footprints;
              const color = e.kind === "tick" ? TYPE_META[e.type!].color : e.kind === "food" ? "var(--meal)" : e.kind === "weight" ? "var(--accent)" : e.kind === "sleep" ? "var(--sleep)" : "var(--habit)";
              return (
                <motion.li
                  key={i} className="relative flex items-center gap-3 text-sm"
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.04 }}
                >
                  <span className="absolute -left-[1.95rem] grid size-6 place-items-center rounded-full border border-border bg-card" style={{ color }}>
                    <Icon className="size-3" aria-hidden />
                  </span>
                  <span className="num w-[4.2rem] shrink-0 text-[11px] text-muted">{e.time ? formatTime(e.time) : "Logged"}</span>
                  <span className="min-w-0 flex-1 truncate" style={{ ["--c" as string]: tint(color) }}>{e.text}</span>
                </motion.li>
              );
            })}
            {d.events.length > 8 && <li className="text-xs text-muted">+{d.events.length - 8} more</li>}
          </ul>
        </li>
      ))}
    </ol>
  );
}

const TONE = { good: "var(--accent)", warn: "var(--warn)", info: "var(--workout)" } as const;

export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="divide-y divide-border">
      {insights.map((s, i) => (
        <motion.li
          key={s.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.06 }}
          className="flex gap-4 py-4 first:pt-0"
        >
          <span className="mt-1 h-10 w-0.5 shrink-0 rounded-full" style={{ background: TONE[s.tone], boxShadow: `0 0 10px ${TONE[s.tone]}` }} aria-hidden />
          <div>
            <p className="text-lg font-semibold leading-tight tracking-[-0.03em]">{s.title}</p>
            <p className="mt-0.5 text-sm text-muted">{s.body}</p>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}
