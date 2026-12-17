"use client";

import { ChevronLeft, ChevronRight, GitCompareArrows } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { VIEWS, type View } from "@/lib/period";

export function RangeBar({ view, offset, hasPrev, compare, canCompare, from, to, today }: {
  view: View; offset: number; hasPrev: boolean; compare: boolean; canCompare: boolean; from: string; to: string; today: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const href = (o: { view?: View; offset?: number; compare?: boolean; from?: string; to?: string }) => {
    const q = new URLSearchParams({ view: o.view ?? view });
    const off = o.offset ?? (o.view ? 0 : offset);
    if (off) q.set("offset", String(off));
    if (o.compare ?? compare) q.set("compare", "1");
    if ((o.view ?? view) === "custom") {
      q.set("from", o.from ?? from);
      q.set("to", o.to ?? to);
    }
    return `/progress?${q}`;
  };
  const rolling = view !== "all" && view !== "custom";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <nav aria-label="Period" className="surface flex max-w-full overflow-x-auto rounded-2xl p-1">
        {VIEWS.map((v) => (
          <Link
            key={v.id} href={href({ view: v.id })} aria-current={view === v.id ? "page" : undefined}
            className={cn("relative flex min-h-10 shrink-0 items-center rounded-xl px-3 text-sm transition-colors", view === v.id ? "font-semibold text-accent-fg" : "text-muted hover:text-fg")}
          >
            {view === v.id && <motion.span layoutId="range-pill" className="absolute inset-0 rounded-xl bg-fg" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className={cn("relative", view === v.id && "text-bg")}>{v.label}</span>
          </Link>
        ))}
        <button
          type="button" onClick={() => setOpen(true)} aria-current={view === "custom" ? "page" : undefined}
          className={cn("min-h-10 shrink-0 rounded-xl px-3 text-sm transition-colors", view === "custom" ? "bg-fg font-semibold text-bg" : "text-muted hover:text-fg")}
        >
          Custom
        </button>
      </nav>
      {rolling && (
        <div className="flex gap-1">
          {hasPrev ? (
            <Button variant="outline" size="icon" asChild><Link href={href({ offset: offset - 1 })} aria-label="Previous period"><ChevronLeft /></Link></Button>
          ) : (
            <Button variant="outline" size="icon" disabled aria-label="Previous period"><ChevronLeft /></Button>
          )}
          {offset < 0 ? (
            <Button variant="outline" size="icon" asChild><Link href={href({ offset: offset + 1 })} aria-label="Next period"><ChevronRight /></Link></Button>
          ) : (
            <Button variant="outline" size="icon" disabled aria-label="Next period"><ChevronRight /></Button>
          )}
        </div>
      )}
      {canCompare && (
        <Button variant={compare ? "primary" : "outline"} asChild className="ml-auto">
          <Link href={href({ compare: !compare })} aria-pressed={compare}><GitCompareArrows /> Compare</Link>
        </Button>
      )}
      <Sheet open={open} onOpenChange={setOpen} title="Custom range">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setOpen(false);
            router.push(href({ view: "custom", from: String(f.get("from")), to: String(f.get("to")), offset: 0 }));
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="From"><Input name="from" type="date" required max={today} defaultValue={from} /></Field>
            <Field label="To"><Input name="to" type="date" required max={today} defaultValue={to} /></Field>
          </div>
          <Button type="submit" className="w-full">Apply</Button>
        </form>
      </Sheet>
    </div>
  );
}
