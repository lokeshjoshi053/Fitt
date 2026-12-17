"use client";

import { AlertTriangle, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { tint, TYPE_META } from "@/lib/colors";
import { cn } from "@/lib/cn";
import type { ItemType } from "@/lib/types";

export type Row = {
  key: string;
  id: number;
  kind: "item" | "custom";
  label: string;
  time: string | null;
  type: ItemType;
  optional: boolean;
  checkedAt: string | null;
  overdue: boolean;
  warning: string | null;
};

export function CheckRow({ row, onToggle, onDelete }: { row: Row; onToggle: () => void; onDelete?: () => void }) {
  const { icon: Icon, label: typeLabel, color } = TYPE_META[row.type];
  const done = row.checkedAt !== null;
  return (
    <li id={`row-${row.key}`} className={cn("relative flex items-center rounded-2xl transition-colors", row.overdue && "bg-warn/[0.06]")}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={onToggle}
        className="group flex min-h-[3.75rem] flex-1 items-center gap-3 rounded-2xl px-3 py-2 text-left transition-all hover:bg-fg/[0.04] active:scale-[0.99]"
      >
        <span className="num w-[4.4rem] shrink-0 text-[11px] leading-tight text-muted">{row.time ?? "Today"}</span>
        <span className="relative grid size-7 shrink-0 place-items-center">
          <span className={cn("absolute inset-0 rounded-full border-2 transition-colors duration-300", done ? "border-accent bg-accent" : "border-muted/60 group-hover:border-fg/60")} />
          {done && (
            <>
              <motion.span
                className="absolute inset-0 rounded-full border-2 border-accent"
                initial={{ scale: 1, opacity: 0.7 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.55 }}
              />
              <svg viewBox="0 0 16 16" className="relative size-4 text-accent-fg" aria-hidden>
                <motion.path
                  d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.5"
                  strokeLinecap="round" strokeLinejoin="round"
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, delay: 0.05 }}
                />
              </svg>
            </>
          )}
        </span>
        <span className="grid size-8 shrink-0 place-items-center rounded-xl" style={{ background: tint(color), color }}>
          <Icon className="size-4" aria-label={typeLabel} />
        </span>
        <span className={cn("min-w-0 flex-1 transition-opacity duration-500", done && "opacity-50")}>
          <span className={cn("block text-sm leading-snug", done && "line-through decoration-muted")}>{row.label}</span>
          {(row.optional || row.overdue) && (
            <span className="mt-0.5 flex gap-2 text-xs">
              {row.optional && <span className="text-muted">Optional</span>}
              {row.overdue && <span className="font-medium text-warn">Overdue</span>}
            </span>
          )}
        </span>
        {row.warning && (
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-danger/60 bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger" title={row.warning}>
            <AlertTriangle className="size-3" aria-hidden /> Warning
          </span>
        )}
      </button>
      {onDelete && (
        <button type="button" onClick={onDelete} aria-label={`Delete ${row.label}`} className="grid size-11 place-items-center text-muted hover:text-danger">
          <Trash2 className="size-4" />
        </button>
      )}
    </li>
  );
}
