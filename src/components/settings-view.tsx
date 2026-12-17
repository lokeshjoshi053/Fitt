"use client";

import { ChevronRight, Download, Upload } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/page-header";
import { useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import type { Units } from "@/lib/types";
import { fromDisplayWeight, toDisplayWeight, weightUnit } from "@/lib/units";
import { saveSettings } from "@/server/actions";
import { importBackup } from "@/server/import";

export type SettingsValues = {
  kcalTarget: number; proteinTarget: number; waterTargetMl: number; stepsTarget: number; sleepStart: string; sleepEnd: string;
  heightCm: number; startWeightKg: number; goalWeightKg: number; startDate: string; dayStartHour: number; units: Units;
};

export function SettingsView({ values }: { values: SettingsValues }) {
  const { pending, run } = useAction();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => Number(f.get(k));
    const str = (k: string) => String(f.get(k));
    // Untouched weights keep their exact stored value rather than a rounded conversion.
    const weight = (k: "startWeightKg" | "goalWeightKg") =>
      str(k) === toDisplayWeight(values[k], values.units).toFixed(1) ? values[k] : fromDisplayWeight(n(k), values.units);
    run(
      () => saveSettings({
        kcalTarget: n("kcalTarget"), proteinTarget: n("proteinTarget"), waterTargetMl: n("waterTargetMl"), stepsTarget: n("stepsTarget"),
        sleepStart: str("sleepStart"), sleepEnd: str("sleepEnd"), heightCm: n("heightCm"), startWeightKg: weight("startWeightKg"),
        goalWeightKg: weight("goalWeightKg"), startDate: str("startDate"), dayStartHour: n("dayStartHour"), units: str("units") as Units,
      }),
      undefined,
      "Settings saved",
    );
  };
  const number = (name: keyof SettingsValues, label: string, step = "1") => (
    <Field label={label}><Input name={name} type="number" inputMode="decimal" step={step} required defaultValue={values[name]} /></Field>
  );
  const weight = (name: "startWeightKg" | "goalWeightKg", label: string) => (
    <Field label={`${label} (${weightUnit(values.units)})`}>
      <Input name={name} type="number" inputMode="decimal" step="0.1" required defaultValue={toDisplayWeight(values[name], values.units).toFixed(1)} />
    </Field>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" />
      <Card className="p-2">
        {[["/settings/routine", "Routine editor"], ["/settings/supplements", "Supplement library"]].map(([href, label]) => (
          <Link key={href} href={href!} className="flex min-h-12 items-center justify-between rounded-xl px-2 text-sm font-medium hover:bg-track">
            {label}<ChevronRight className="size-4 text-muted" aria-hidden />
          </Link>
        ))}
      </Card>

      <Card>
        <CardTitle>Targets and plan</CardTitle>
        <form key={JSON.stringify(values)} onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {number("kcalTarget", "Calories (kcal)")}
            {number("proteinTarget", "Protein (g)")}
            {number("waterTargetMl", "Water (ml)")}
            {number("stepsTarget", "Steps")}
            <Field label="Bed time target"><Input name="sleepStart" type="time" required defaultValue={values.sleepStart} /></Field>
            <Field label="Wake time target"><Input name="sleepEnd" type="time" required defaultValue={values.sleepEnd} /></Field>
            {number("heightCm", "Height (cm)", "0.1")}
            {weight("startWeightKg", "Start weight")}
            {weight("goalWeightKg", "Goal weight")}
            <Field label="Start date"><Input name="startDate" type="date" required defaultValue={values.startDate} /></Field>
            <Field label="Day starts at (hour)">
              <Select name="dayStartHour" defaultValue={values.dayStartHour}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{`${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`}</option>)}
              </Select>
            </Field>
            <Field label="Weight units">
              <Select name="units" defaultValue={values.units}>
                <option value="metric">kg / cm</option>
                <option value="imperial">lb / in</option>
              </Select>
            </Field>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>Save</Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Theme</CardTitle>
        <div className="flex gap-2" role="group" aria-label="Theme">
          {["light", "dark", "system"].map((t) => (
            <Button key={t} variant={mounted && theme === t ? "primary" : "outline"} aria-pressed={mounted && theme === t} className="flex-1 capitalize" onClick={() => setTheme(t)}>
              {t}
            </Button>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>Your data</CardTitle>
        <div className="space-y-2">
          <Button variant="outline" className="w-full" asChild><a href="/api/export" download><Download /> Export everything (JSON)</a></Button>
          <form action="/api/export" method="get" className="flex gap-2">
            <Select name="table" aria-label="CSV table">
              <option value="daily">Daily summary</option>
              <option value="weights">Weights</option>
              <option value="foodEntries">Food entries</option>
              <option value="dailyChecks">Routine ticks</option>
              <option value="dailyMetrics">Water, steps, sleep</option>
              <option value="customDayItems">Custom items</option>
              <option value="routineItems">Routine</option>
              <option value="supplements">Supplements</option>
              <option value="favouriteMeals">Favourite meals</option>
              <option value="weeklyReports">Weekly reports</option>
              <option value="settings">Settings</option>
            </Select>
            <Button type="submit" variant="outline">CSV</Button>
          </form>
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium focus-within:ring-2 focus-within:ring-accent">
            <Upload className="size-4" aria-hidden /> {pending ? "Working…" : "Import JSON backup"}
            <input
              type="file" accept="application/json,.json" className="sr-only" disabled={pending}
              onChange={async (e) => {
                const input = e.target;
                const file = input.files?.[0];
                if (file && confirm("Importing replaces ALL current data. Continue?")) {
                  const json = await file.text();
                  run(() => importBackup(json), undefined, "Data imported");
                }
                input.value = "";
              }}
            />
          </label>
        </div>
      </Card>

    </div>
  );
}
