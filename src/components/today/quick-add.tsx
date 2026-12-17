"use client";

import { Droplets, Footprints, Moon, Plus, Scale } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { prettyDate } from "@/lib/dates";
import type { Units } from "@/lib/types";
import { fromDisplayWeight, toDisplayWeight, weightUnit } from "@/lib/units";
import { addWater, logSleep, logSteps, logWeight } from "@/server/actions";

type Panel = "menu" | "steps" | "sleep" | "weight" | null;

export type QuickAddProps = {
  today: string;
  nights: string[];
  defaultNight: string;
  steps: number | null;
  lastWeightKg: number;
  units: Units;
  sleepStart: string;
  sleepEnd: string;
  onWater: (ml: number) => void;
};

export function QuickAdd(p: QuickAddProps) {
  const [panel, setPanel] = useState<Panel>(null);
  const { pending, run } = useAction();
  const close = () => setPanel(null);
  const water = (ml: number) => {
    p.onWater(ml);
    run(() => addWater(ml));
  };
  const buttons = (
    <div className="grid grid-cols-4 gap-2">
      {[
        { label: "+250 ml", icon: Droplets, onClick: () => { water(250); close(); } },
        { label: "Steps", icon: Footprints, onClick: () => setPanel("steps") },
        { label: "Sleep", icon: Moon, onClick: () => setPanel("sleep") },
        { label: "Weight", icon: Scale, onClick: () => setPanel("weight") },
      ].map(({ label, icon: Icon, onClick }) => (
        <Button key={label} variant="outline" className="h-[4.25rem] flex-col gap-1.5 rounded-[20px] px-1 text-xs" onClick={onClick}>
          <Icon className="!size-5" aria-hidden /> {label}
        </Button>
      ))}
    </div>
  );

  return (
    <>
      {buttons}
      <Button
        size="icon"
        aria-label="Quick add"
        onClick={() => setPanel("menu")}
        className="fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom))] right-5 z-30 size-14 rounded-full md:bottom-8 md:right-8"
      >
        <Plus className="!size-6" />
      </Button>

      <Sheet open={panel === "menu"} onOpenChange={close} title="Quick add">
        <div className="space-y-2">
          {buttons}
          <Button variant="ghost" className="w-full" onClick={() => { water(-250); close(); }}>Undo 250 ml water</Button>
        </div>
      </Sheet>

      <Sheet open={panel === "steps"} onOpenChange={close} title="Log steps">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Number(new FormData(e.currentTarget).get("steps"));
            run(() => logSteps(v), close, "Steps saved");
          }}
        >
          <Field label="Total steps today">
            <Input name="steps" type="number" inputMode="numeric" min={0} max={100000} defaultValue={p.steps ?? ""} required />
          </Field>
          <Button type="submit" className="w-full" disabled={pending}>Save</Button>
        </form>
      </Sheet>

      <Sheet open={panel === "sleep"} onOpenChange={close} title="Log sleep">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(
              () => logSleep({ date: String(f.get("date")), bedTime: String(f.get("bed")), wakeTime: String(f.get("wake")) }),
              close,
              "Sleep saved",
            );
          }}
        >
          <Field label="Night of">
            <Select name="date" defaultValue={p.defaultNight}>
              {p.nights.map((d) => <option key={d} value={d}>{prettyDate(d, "EEE d MMM")}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Bed time"><Input name="bed" type="time" defaultValue={p.sleepStart} required /></Field>
            <Field label="Wake time"><Input name="wake" type="time" defaultValue={p.sleepEnd} required /></Field>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>Save</Button>
        </form>
      </Sheet>

      <Sheet open={panel === "weight"} onOpenChange={close} title="Log today's weight">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Number(new FormData(e.currentTarget).get("weight"));
            run(
              () => logWeight({ date: p.today, weightKg: fromDisplayWeight(v, p.units), waistCm: null, bodyFatPct: null }),
              close,
              "Weight saved",
            );
          }}
        >
          <Field label={`Weight (${weightUnit(p.units)})`}>
            <Input name="weight" type="number" inputMode="decimal" step="0.1" required
              defaultValue={toDisplayWeight(p.lastWeightKg, p.units).toFixed(1)} />
          </Field>
          <Button type="submit" className="w-full" disabled={pending}>Save</Button>
        </form>
      </Sheet>
    </>
  );
}
