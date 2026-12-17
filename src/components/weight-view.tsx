"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { WeightChart } from "@/components/charts/charts";
import { PageHeader } from "@/components/page-header";
import { useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Empty, Stat } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { prettyDate } from "@/lib/dates";
import { movingAverage } from "@/lib/stats";
import type { Units } from "@/lib/types";
import { fmtChange, fmtWeight, fromDisplayLength, fromDisplayWeight, lengthUnit, toDisplayLength, toDisplayWeight, weightUnit } from "@/lib/units";
import { deleteWeight, logWeight } from "@/server/actions";

type W = { id: number; date: string; weightKg: number; waistCm: number | null; bodyFatPct: number | null };

export function WeightView({ today, units, weights, startKg, goalKg, current, change, lost, eta, enoughForEta }: {
  today: string; units: Units; weights: W[]; startKg: number; goalKg: number;
  current: number | null; change: number | null; lost: number | null; eta: string | null; enoughForEta: boolean;
}) {
  const [date, setDate] = useState(today);
  const { pending, run } = useAction();
  const entry = weights.find((w) => w.date === date);
  const data = movingAverage(weights).map((w) => ({
    date: w.date, weight: toDisplayWeight(w.weightKg, units), avg: toDisplayWeight(w.avg, units),
  }));
  const toGoal = current === null ? null : Math.max(0, current - goalKg);

  return (
    <div className="space-y-4">
      <PageHeader title="Weight" sub="Daily swings ±1 kg from water and salt. Judge the weekly average." />

      <Card>
        <form
          key={`${date}-${entry?.weightKg}`}
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const opt = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
            const waist = opt("waist");
            run(
              () => logWeight({
                date,
                weightKg: fromDisplayWeight(Number(f.get("weight")), units),
                waistCm: waist === null ? null : fromDisplayLength(waist, units),
                bodyFatPct: opt("fat"),
              }),
              undefined,
              "Saved",
            );
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><Input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
            <Field label={`Weight (${weightUnit(units)})`}>
              <Input name="weight" type="number" inputMode="decimal" step="0.1" required
                defaultValue={entry ? toDisplayWeight(entry.weightKg, units).toFixed(1) : ""} />
            </Field>
            <Field label={`Waist (${lengthUnit(units)}), weekly`}>
              <Input name="waist" type="number" inputMode="decimal" step="0.1" defaultValue={entry?.waistCm ? toDisplayLength(entry.waistCm, units).toFixed(1) : ""} />
            </Field>
            <Field label="Body fat %, optional">
              <Input name="fat" type="number" inputMode="decimal" step="0.1" defaultValue={entry?.bodyFatPct?.toFixed(1) ?? ""} />
            </Field>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>{entry ? "Update" : "Save"}</Button>
        </form>
      </Card>

      {weights.length === 0 ? (
        <Card><Empty text="Log your first weight using the form above." /></Card>
      ) : (
        <>
          <Card><CardTitle>Trend</CardTitle><WeightChart data={data} goal={toDisplayWeight(goalKg, units)} unit={weightUnit(units)} /></Card>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Start" value={fmtWeight(startKg, units)} />
            <Stat label="7-day average" value={fmtWeight(current, units)} />
            <Stat label="Change this week" value={fmtChange(change, units)} />
            <Stat label="Total lost" value={fmtWeight(lost, units)} sub={lost !== null && lost < 0 ? "Negative means gained" : undefined} />
            <Stat label="To goal" value={fmtWeight(toGoal, units)} sub={`Goal ${fmtWeight(goalKg, units)}`} />
            <Stat label="Estimated goal date" value={eta ? prettyDate(eta, "d MMM yy") : "–"}
              sub={eta ? "At your current rate" : enoughForEta ? "Trend isn't falling yet" : "Needs 14 days of data"} />
          </div>
          <Card>
            <CardTitle>History</CardTitle>
            <ul className="divide-y divide-border">
              {[...weights].reverse().slice(0, 30).map((w) => (
                <li key={w.id} className="flex items-center gap-3 py-1 text-sm">
                  <button type="button" className="min-h-11 flex-1 text-left" onClick={() => { setDate(w.date); scrollTo({ top: 0, behavior: "smooth" }); }}>
                    {prettyDate(w.date, "EEE d MMM")}
                  </button>
                  <span className="num">
                    {fmtWeight(w.weightKg, units)}
                    {w.waistCm ? ` · waist ${toDisplayLength(w.waistCm, units).toFixed(1)} ${lengthUnit(units)}` : ""}
                    {w.bodyFatPct ? ` · ${w.bodyFatPct.toFixed(1)}%` : ""}
                  </span>
                  <button type="button" aria-label={`Delete weight for ${w.date}`} className="grid size-11 place-items-center text-muted"
                    onClick={() => confirm("Delete this entry?") && run(() => deleteWeight(w.id))}><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
