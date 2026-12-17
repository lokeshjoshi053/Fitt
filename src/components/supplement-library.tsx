"use client";

import { AlertTriangle, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, Empty } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { deleteSupplement, saveSupplement } from "@/server/actions";

type Supp = {
  id: number; name: string; brand: string; dose: string; timing: string; purpose: string;
  caffeineMg: number | null; sodiumMg: number | null; warning: string; maxPerDay: number | null;
};

const TEXT = [["name", "Name"], ["brand", "Brand"], ["dose", "Dose"], ["timing", "Timing"], ["purpose", "Purpose"], ["warning", "Warning"]] as const;
const NUMBERS = [["caffeineMg", "Caffeine (mg)"], ["sodiumMg", "Sodium (mg)"], ["maxPerDay", "Max per day"]] as const;

export function SupplementLibrary({ supplements }: { supplements: Supp[] }) {
  const [editing, setEditing] = useState<Supp | "new" | null>(null);
  const { pending, run } = useAction();
  const current = editing === "new" ? null : editing;
  return (
    <div className="space-y-3">
      <PageHeader title="Supplements" right={<Button onClick={() => setEditing("new")}><Plus /> Add</Button>} />
      {supplements.length === 0 && <Card><Empty text="No supplements yet." action={<Button onClick={() => setEditing("new")}>Add one</Button>} /></Card>}
      {supplements.map((s) => (
        <Card key={s.id}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">{s.name}</h2>
              <p className="text-xs text-muted">{s.brand}</p>
            </div>
            <Button variant="ghost" size="icon" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil /></Button>
          </div>
          <dl className="mt-1 grid grid-cols-[5rem_1fr] gap-x-2 gap-y-1 text-sm">
            {[["Dose", s.dose], ["Timing", s.timing], ["Purpose", s.purpose], ["Caffeine", s.caffeineMg ? `${s.caffeineMg} mg` : ""], ["Sodium", s.sodiumMg ? `${s.sodiumMg} mg` : ""]]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
              ))}
          </dl>
          {s.warning && (
            <p className="mt-2 flex gap-2 rounded-xl border border-danger p-2 text-sm text-danger">
              <AlertTriangle className="size-4 shrink-0" aria-hidden /> {s.warning}
            </p>
          )}
        </Card>
      ))}
      <Sheet open={editing !== null} onOpenChange={() => setEditing(null)} title={current ? "Edit supplement" : "Add supplement"}>
        <form
          key={current?.id ?? "new"}
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const str = (k: string) => String(f.get(k) ?? "");
            const n = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
            run(
              () => saveSupplement({
                id: current?.id ?? null, name: str("name"), brand: str("brand"), dose: str("dose"), timing: str("timing"),
                purpose: str("purpose"), warning: str("warning"), caffeineMg: n("caffeineMg"), sodiumMg: n("sodiumMg"), maxPerDay: n("maxPerDay"),
              }),
              () => setEditing(null),
            );
          }}
        >
          {TEXT.map(([k, label]) => (
            <Field key={k} label={label}><Input name={k} required={k === "name"} defaultValue={current?.[k] ?? ""} /></Field>
          ))}
          <div className="grid grid-cols-3 gap-2">
            {NUMBERS.map(([k, label]) => (
              <Field key={k} label={label}><Input name={k} type="number" inputMode="numeric" min={k === "maxPerDay" ? 1 : 0} defaultValue={current?.[k] ?? ""} /></Field>
            ))}
          </div>
          <Button type="submit" className="w-full" disabled={pending}>Save</Button>
          {current && (
            <Button type="button" variant="danger" className="w-full" disabled={pending}
              onClick={() => confirm(`Delete ${current.name}?`) && run(() => deleteSupplement(current.id), () => setEditing(null))}>
              Delete
            </Button>
          )}
        </form>
      </Sheet>
    </div>
  );
}
