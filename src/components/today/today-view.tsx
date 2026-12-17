"use client";

import { AlertTriangle, Coffee, Flame, ListChecks, WifiOff } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast, useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Empty } from "@/components/ui/card";
import { CAFFEINE_LIMIT_MG, caffeineSummary, type Intake } from "@/lib/caffeine";
import { TYPE_META } from "@/lib/colors";
import { cn } from "@/lib/cn";
import { BLOCKS, formatTime, greeting, minutesIntoDay, istClock, istDate, planDate, prettyDate, shiftDate, timeBlock } from "@/lib/dates";
import { enqueue, flush, opKey, readQueue, type TickOp } from "@/lib/offline";
import type { ItemType, Units } from "@/lib/types";
import { deleteCustomItem } from "@/server/actions";
import { CheckRow, type Row } from "./check-row";
import { AddCustomItem } from "./custom-item";
import { QuickAdd } from "./quick-add";
import { DayStrip } from "./day-strip";
import { ConcentricRings, RingLegend } from "./rings";
import { AnimatedNumber } from "@/components/ui/animated-number";

export type TodayProps = {
  today: string;
  dayNumber: number;
  streak: number;
  dayStartHour: number;
  units: Units;
  targets: { kcal: number; protein: number; water: number; steps: number };
  sleep: { start: string; end: string };
  items: { id: number; label: string; time: string; type: ItemType; optional: boolean; supplementId: number | null; water: number }[];
  /** Includes removed items so their caffeine still counts. */
  intakeItems: { id: number; supplementId: number | null }[];
  supplements: { id: number; name: string; caffeineMg: number | null; maxPerDay: number | null; warning: string }[];
  checks: { itemId: number; at: string }[];
  custom: { id: number; label: string; type: ItemType; supplementId: number | null; at: string | null }[];
  eaten: { kcal: number; protein: number };
  manualWaterMl: number;
  steps: number | null;
  lastWeightKg: number;
  now: string;
};

const FILTERS: (ItemType | "all")[] = ["all", "supplement", "meal", "workout", "sleep", "habit"];

export function TodayView(p: TodayProps & { banner?: ReactNode }) {
  const [now, setNow] = useState(() => new Date(p.now));
  const [overrides, setOverrides] = useState<Record<string, string | null>>({});
  const [filter, setFilter] = useState<ItemType | "all">("all");
  const [waterDelta, setWaterDelta] = useState(0);
  const [online, setOnline] = useState(true);
  const { run } = useAction();

  // Server data already includes earlier quick-adds.
  useEffect(() => setWaterDelta(0), [p.manualWaterMl]);

  useEffect(() => {
    setNow(new Date());
    const clock = setInterval(() => setNow(new Date()), 60_000);
    setOverrides(Object.fromEntries(readQueue().map((o) => [opKey(o), o.checked ? o.at : null])));
    const sync = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) void flush(toast);
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      clearInterval(clock);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const stale = planDate(now, p.dayStartHour) !== p.today;
  const nowMin = minutesIntoDay(istClock(now), p.dayStartHour);
  const serverChecks = useMemo(() => new Map(p.checks.map((c) => [c.itemId, c.at])), [p.checks]);
  const checkedAt = useCallback(
    (kind: "item" | "custom", id: number, server: string | null) => {
      const o = overrides[opKey({ kind, date: p.today, id })];
      return o === undefined ? server : o;
    },
    [overrides, p.today],
  );

  const suppById = new Map(p.supplements.map((s) => [s.id, s]));
  const itemRows: Row[] = [...p.items].map((i) => {
    const at = checkedAt("item", i.id, serverChecks.get(i.id) ?? null);
    return {
      key: `i${i.id}`, id: i.id, kind: "item", label: i.label, time: formatTime(i.time), type: i.type, optional: i.optional,
      checkedAt: at,
      overdue: !at && !i.optional && !stale && minutesIntoDay(i.time, p.dayStartHour) < nowMin,
      warning: (i.supplementId && suppById.get(i.supplementId)?.maxPerDay != null && suppById.get(i.supplementId)?.warning) || null,
    };
  });
  const customRows: Row[] = p.custom.map((c) => ({
    key: `c${c.id}`, id: c.id, kind: "custom", label: c.label, time: null, type: c.type, optional: false,
    checkedAt: checkedAt("custom", c.id, c.at), overdue: false,
    warning: (c.supplementId && suppById.get(c.supplementId)?.maxPerDay != null && suppById.get(c.supplementId)?.warning) || null,
  }));

  const counted = [...itemRows.filter((r) => !r.optional), ...customRows];
  const done = counted.filter((r) => r.checkedAt).length;
  const pct = counted.length ? Math.round((done / counted.length) * 100) : 0;

  const water =
    Math.max(0, p.manualWaterMl + waterDelta) +
    p.items.filter((i) => checkedAt("item", i.id, serverChecks.get(i.id) ?? null)).reduce((a, i) => a + i.water, 0);

  const intakes: Intake[] = [];
  const addIntake = (suppId: number | null, at: string | null) => {
    const s = suppId ? suppById.get(suppId) : undefined;
    if (s && at) intakes.push({ supplementId: s.id, name: s.name, caffeineMg: s.caffeineMg, maxPerDay: s.maxPerDay, checkedAt: new Date(at) });
  };
  for (const i of p.intakeItems) addIntake(i.supplementId, checkedAt("item", i.id, serverChecks.get(i.id) ?? null));
  for (const c of p.custom) addIntake(c.supplementId, checkedAt("custom", c.id, c.at));
  const caffeine = caffeineSummary(intakes, p.dayStartHour);

  // Confetti only on the transition to 100%, not when opening a finished day.
  const previousPct = useRef<number | null>(null);
  useEffect(() => {
    if (previousPct.current !== null && previousPct.current < 100 && pct === 100) {
      void import("canvas-confetti").then(({ default: confetti }) =>
        confetti({ particleCount: 60, spread: 70, startVelocity: 30, scalar: 0.8, origin: { y: 0.7 }, disableForReducedMotion: true }),
      );
    }
    previousPct.current = pct;
  }, [pct]);

  const toggle = (row: Row) => {
    const op: TickOp = { kind: row.kind, date: p.today, id: row.id, checked: !row.checkedAt, at: new Date().toISOString() };
    setOverrides((o) => ({ ...o, [opKey(op)]: op.checked ? op.at : null }));
    enqueue(op);
    void flush(toast);
  };

  const show = (r: Row) => filter === "all" || r.type === filter;
  const night = nowMin >= minutesIntoDay("22:00", p.dayStartHour) ? p.today : shiftDate(p.today, -1);
  const stripItems = itemRows.map((r, i) => ({
    key: r.key, label: r.label, min: minutesIntoDay(p.items[i]!.time, p.dayStartHour), color: TYPE_META[r.type].color,
    done: r.checkedAt !== null, overdue: r.overdue,
  }));
  const pick = (key: string) => {
    const el = document.getElementById(`row-${key}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.animate([{ background: "color-mix(in srgb, var(--accent) 22%, transparent)" }, { background: "transparent" }], { duration: 1200 });
  };
  const rings = [
    { label: "Routine", value: pct, target: 100, unit: "%", color: "var(--accent)" },
    { label: "Calories", value: p.eaten.kcal, target: p.targets.kcal, unit: "kcal", color: "var(--meal)" },
    { label: "Protein", value: p.eaten.protein, target: p.targets.protein, unit: "g", color: "var(--supplement)" },
    { label: "Water", value: water, target: p.targets.water, unit: "ml", color: "var(--water)" },
  ];
  const stepsPct = Math.min(100, ((p.steps ?? 0) / p.targets.steps) * 100);

  return (
    <div className="space-y-5 pb-4">
      <header className="flex items-end justify-between gap-4 pt-8">
        <div>
          <p className="eyebrow">
            {prettyDate(p.today, "EEEE, d MMMM")}
            {!stale && istDate(now) !== p.today && ` · plan day until ${p.dayStartHour % 12 || 12} ${p.dayStartHour < 12 ? "AM" : "PM"}`}
          </p>
          <h1 className="display mt-3 text-[3.25rem] sm:text-6xl">
            {p.dayNumber > 0 ? <>Day <span className="text-accent"><AnimatedNumber value={p.dayNumber} /></span></> : `Starts in ${1 - p.dayNumber}d`}
          </h1>
          <p className="mt-3 text-muted">{greeting(now)}.</p>
        </div>
        <p className="surface mb-1 flex items-center gap-2 rounded-full px-4 py-2" title="Days in a row with at least 80% of the routine done">
          <Flame className="size-5 text-meal" aria-hidden />
          <span className="display num text-2xl"><AnimatedNumber value={p.streak} /></span>
          <span className="eyebrow">streak</span>
        </p>
      </header>

      {!online && (
        <p className="surface flex items-center gap-2 rounded-2xl p-3 text-sm">
          <WifiOff className="size-4" aria-hidden /> Offline. Ticks are saved on this device and sync later.
        </p>
      )}
      {stale && (
        <p className="rounded-2xl border border-warn p-3 text-sm text-warn">
          A new day has started. <button type="button" className="underline" onClick={() => location.reload()}>Reload</button>
        </p>
      )}
      <div aria-live="assertive" className="space-y-2 empty:hidden">
        {caffeine.alerts.map((a) => (
          <p key={a} role="alert" className="flex gap-2 rounded-2xl border border-danger/60 bg-danger/10 p-3.5 text-sm font-medium text-danger">
            <AlertTriangle className="size-4 shrink-0 translate-y-0.5" aria-hidden /> {a}
          </p>
        ))}
      </div>

      {p.banner}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_23rem] 2xl:grid-cols-[minmax(0,1fr)_28rem] lg:items-start">
        <aside className="space-y-4 lg:sticky lg:top-6 lg:order-2">
          <Card className="relative overflow-hidden p-6">
            <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/10 blur-3xl" aria-hidden />
            <ConcentricRings
              rings={rings}
              center={
                <div>
                  <p className="display num text-4xl"><AnimatedNumber value={pct} /><span className="text-xl text-muted">%</span></p>
                  <p className="eyebrow mt-1">routine</p>
                </div>
              }
            />
            <div className="mt-7"><RingLegend rings={rings} /></div>
            <div className="mt-6 border-t border-border pt-4">
              <p className="flex items-baseline justify-between text-sm">
                <span className="eyebrow">Steps</span>
                <span className="num"><span className="font-semibold">{p.steps?.toLocaleString("en-IN") ?? "not logged"}</span><span className="text-muted"> / {p.targets.steps.toLocaleString("en-IN")}</span></span>
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-track"><div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${stepsPct}%` }} /></div>
            </div>
          </Card>

          <Card className="p-5">
            <CardTitle eyebrow="Plan day">Timeline</CardTitle>
            <DayStrip items={stripItems} nowMin={stale ? null : nowMin} dayStartHour={p.dayStartHour} onPick={pick} />
          </Card>

          <QuickAdd
            today={p.today} nights={Array.from({ length: 7 }, (_, i) => shiftDate(p.today, -i))} defaultNight={night}
            steps={p.steps} lastWeightKg={p.lastWeightKg} units={p.units} sleepStart={p.sleep.start} sleepEnd={p.sleep.end}
            onWater={(ml) => setWaterDelta((d) => d + ml)}
          />

          <Card className="p-5">
            <p className="flex items-center justify-between text-sm">
              <span className="eyebrow flex items-center gap-2"><Coffee className="size-3.5" aria-hidden /> Caffeine</span>
              <span className="num"><span className="text-base font-semibold">{caffeine.totalMg}</span> <span className="text-muted">/ {CAFFEINE_LIMIT_MG} mg</span></span>
            </p>
            <div
              className="relative mt-3 h-2 rounded-full bg-track" role="meter" aria-label="Caffeine today"
              aria-valuemin={0} aria-valuemax={CAFFEINE_LIMIT_MG} aria-valuenow={Math.min(caffeine.totalMg, CAFFEINE_LIMIT_MG)}
            >
              <div
                className={cn("h-2 rounded-full transition-all duration-700", caffeine.totalMg > CAFFEINE_LIMIT_MG ? "bg-danger" : caffeine.totalMg > 300 ? "bg-warn" : "bg-accent")}
                style={{ width: `${Math.min(100, (caffeine.totalMg / CAFFEINE_LIMIT_MG) * 100)}%` }}
              />
              <span className="absolute -top-1 right-0 h-4 w-0.5 rounded-full bg-fg/60" aria-hidden />
            </div>
            <p className="mt-2.5 text-xs text-muted">Counts ticked supplements only, not tea or coffee.</p>
          </Card>
        </aside>

        <div className="space-y-4 lg:order-1">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="group" aria-label="Filter checklist">
            {FILTERS.map((f) => (
              <button
                key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
                className={cn(
                  "min-h-11 shrink-0 rounded-full border px-4 text-sm transition-all active:scale-95",
                  filter === f ? "border-fg bg-fg font-medium text-bg" : "border-border bg-card-2/60 text-muted hover:border-fg/30 hover:text-fg",
                )}
              >
                {f === "all" ? "All" : TYPE_META[f].plural}
              </button>
            ))}
          </div>

          {itemRows.length === 0 && customRows.length === 0 && (
            <Card>
              <Empty text="No routine yet. Run the seed script, or add your first item." action={<Button asChild><Link href="/settings/routine">Edit routine</Link></Button>} />
            </Card>
          )}
          {BLOCKS.map((block) => {
            const inBlock = itemRows.filter((r, i) => timeBlock(p.items[i]!.time) === block);
            const rows = inBlock.filter(show);
            if (!rows.length) return null;
            const doneCount = inBlock.filter((r) => r.checkedAt).length;
            return (
              <Card key={block} className="p-2">
                <div className="px-3 pb-2 pt-3">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-[15px] font-semibold tracking-tight">{block}</h2>
                    <span className="num text-xs text-muted">{doneCount}/{inBlock.length}</span>
                  </div>
                  <div className="mt-2 h-0.5 rounded-full bg-track"><div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${(doneCount / inBlock.length) * 100}%` }} /></div>
                </div>
                <ul className="space-y-0.5">{rows.map((r) => <CheckRow key={r.key} row={r} onToggle={() => toggle(r)} />)}</ul>
              </Card>
            );
          })}
          {customRows.filter(show).length > 0 && (
            <Card className="p-2">
              <div className="px-3 pb-2 pt-3"><h2 className="text-[15px] font-semibold tracking-tight">Added today</h2></div>
              <ul className="space-y-0.5">
                {customRows.filter(show).map((r) => (
                  <CheckRow key={r.key} row={r} onToggle={() => toggle(r)} onDelete={() => run(() => deleteCustomItem(r.id))} />
                ))}
              </ul>
            </Card>
          )}

          <div className="flex flex-wrap gap-2">
            <AddCustomItem supplements={p.supplements} />
            <Button variant="outline" className="flex-1" asChild>
              <Link href="/settings/routine"><ListChecks /> Edit routine</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
