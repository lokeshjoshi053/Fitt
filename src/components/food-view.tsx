"use client";

import { Camera, ChevronLeft, ChevronRight, Copy, Pencil, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/page-header";
import { toast, useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Empty } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { prettyDate, shiftDate } from "@/lib/dates";
import { compressImage } from "@/lib/image";
import { MEAL_SLOTS, type MealSlot } from "@/lib/types";
import { estimateMeal } from "@/server/estimate";
import { deleteFavourite, deleteFood, logFavourite, saveFavourite, saveFood, uploadPhoto } from "@/server/actions";

const PROMPT = "Estimate calories, protein, carbs and fat for this Indian vegetarian meal. Give single numbers.";

type Macros = { kcal: number; proteinG: number; carbsG: number; fatG: number };
type Entry = Macros & { id: number; slot: MealSlot; imageUrl: string | null; note: string };
type Fav = Macros & { id: number; name: string; slot: MealSlot };

export function FoodView({ date, today, entries, favourites, targets }: {
  date: string; today: string; entries: Entry[]; favourites: Fav[]; targets: { kcal: number; protein: number };
}) {
  const [editing, setEditing] = useState<Entry | "new" | null>(null);
  const [slot, setSlot] = useState<string>("");
  const { pending, run } = useAction();
  const total = (k: keyof Macros) => Math.round(entries.reduce((a, e) => a + e[k], 0));
  const left = targets.kcal - total("kcal");

  const copyPrompt = () =>
    navigator.clipboard.writeText(PROMPT).then(() => toast("Prompt copied"), () => toast(PROMPT));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Food"
        sub={date === today ? "Today" : prettyDate(date, "EEEE, d MMM")}
        right={
          <div className="flex gap-1">
            <Button variant="outline" size="icon" asChild><Link href={`/food?date=${shiftDate(date, -1)}`} aria-label="Previous day"><ChevronLeft /></Link></Button>
            {date < today && <Button variant="outline" size="icon" asChild><Link href={`/food?date=${shiftDate(date, 1)}`} aria-label="Next day"><ChevronRight /></Link></Button>}
          </div>
        }
      />

      <Card>
        <div className="flex items-end justify-between">
          <div>
            <p className="num text-4xl font-bold">{total("kcal").toLocaleString("en-IN")}</p>
            <p className="text-sm text-muted">of {targets.kcal.toLocaleString("en-IN")} kcal</p>
          </div>
          <p className="text-right">
            <span className={`num text-2xl font-bold ${left < 0 ? "text-warn" : "text-accent"}`}>{Math.abs(left)}</span>
            <span className="block text-sm text-muted">{left < 0 ? "kcal over" : "kcal left"}</span>
          </p>
        </div>
        <div className="mt-3 h-2 rounded-full bg-track"><div className="h-2 rounded-full bg-meal" style={{ width: `${Math.min(100, (total("kcal") / targets.kcal) * 100)}%` }} /></div>
        <p className="num mt-3 text-sm text-muted">Protein {total("proteinG")} / {targets.protein} g · Carbs {total("carbsG")} g · Fat {total("fatG")} g</p>
      </Card>

      <div className="flex gap-2">
        <Button className="flex-1" onClick={() => setEditing("new")}><Plus /> Add food</Button>
        <Button variant="outline" className="flex-1" onClick={copyPrompt}><Copy /> Copy prompt for Claude</Button>
      </div>

      {entries.length === 0 ? (
        <Card><Empty text="Nothing logged for this day." action={<Button onClick={() => setEditing("new")}><Camera /> Log a meal</Button>} /></Card>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {entries.map((e) => (
            <li key={e.id} className="overflow-hidden rounded-2xl border border-border bg-card">
              {e.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- already compressed client-side
                <img src={e.imageUrl} alt={e.note || e.slot} loading="lazy" className="aspect-square w-full object-cover" />
              ) : (
                <div className="grid aspect-square place-items-center bg-track p-3 text-center text-sm text-muted">{e.note || e.slot}</div>
              )}
              <div className="p-2">
                <p className="text-sm font-semibold">{e.slot}</p>
                {e.note && <p className="truncate text-xs text-muted">{e.note}</p>}
                <p className="mt-1 flex flex-wrap gap-1 text-xs">
                  <span className="num rounded-full border border-meal px-2 py-0.5 text-meal">{e.kcal} kcal</span>
                  <span className="num rounded-full border border-supplement px-2 py-0.5 text-supplement">{e.proteinG} g protein</span>
                </p>
                <div className="mt-1 flex justify-between">
                  <button type="button" aria-label={`Save ${e.slot} as favourite`} className="grid size-11 place-items-center text-muted" disabled={pending}
                    onClick={() => run(() => saveFavourite({ name: e.note.slice(0, 80) || `${e.slot} standard`, slot: e.slot, kcal: e.kcal, proteinG: e.proteinG, carbsG: e.carbsG, fatG: e.fatG }), undefined, "Saved to favourites")}>
                    <Star className="size-4" />
                  </button>
                  <button type="button" aria-label={`Edit ${e.slot}`} className="grid size-11 place-items-center text-muted" onClick={() => setEditing(e)}><Pencil className="size-4" /></button>
                  <button type="button" aria-label={`Delete ${e.slot}`} className="grid size-11 place-items-center text-danger" disabled={pending}
                    onClick={() => confirm("Delete this entry?") && run(() => deleteFood(e.id))}><Trash2 className="size-4" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Card>
        <CardTitle>Favourite meals</CardTitle>
        {favourites.length === 0 ? (
          <p className="text-sm text-muted">Tap the star on an entry to re-log it with one tap.</p>
        ) : (
          <ul className="divide-y divide-border">
            {favourites.map((f) => (
              <li key={f.id} className="flex items-center gap-2 py-1">
                <button type="button" disabled={pending} className="min-h-11 flex-1 text-left"
                  onClick={() => run(() => logFavourite({ id: f.id, date, slot: f.slot }), undefined, `Logged ${f.name}`)}>
                  <span className="block text-sm font-medium">{f.name}</span>
                  <span className="num text-xs text-muted">{f.slot} · {f.kcal} kcal · {f.proteinG} g protein</span>
                </button>
                <button type="button" aria-label={`Remove favourite ${f.name}`} className="grid size-11 place-items-center text-muted" onClick={() => run(() => deleteFavourite(f.id))}><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Sheet open={editing !== null} onOpenChange={() => { setEditing(null); setSlot(""); }} title={editing === "new" ? "Add food" : "Edit food"}>
        {editing !== null && (
          <FoodForm key={editing === "new" ? "new" : editing.id} date={date} entry={editing === "new" ? null : editing}
            slot={slot} onSlot={setSlot} onCopy={copyPrompt} onDone={() => { setEditing(null); setSlot(""); }} />
        )}
      </Sheet>
    </div>
  );
}

function FoodForm({ date, entry, slot, onSlot, onCopy, onDone }: {
  date: string; entry: Entry | null; slot: string; onSlot: (s: string) => void; onCopy: () => void; onDone: () => void;
}) {
  const [imageUrl, setImageUrl] = useState(entry?.imageUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [estimating, setEstimating] = useState(false);
  const [v, setV] = useState({
    kcal: entry?.kcal?.toString() ?? "", protein: entry?.proteinG?.toString() ?? "",
    carbs: entry?.carbsG?.toString() ?? "", fat: entry?.fatG?.toString() ?? "", note: entry?.note ?? "",
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value }));
  const { pending, run } = useAction();

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      const small = await compressImage(file);
      form.set("photo", small);
      const est = new FormData();
      est.set("photo", small);
      setEstimating(true);
      const guess = estimateMeal(est).finally(() => setEstimating(false));
      const res = await uploadPhoto(form);
      if (res.ok) setImageUrl(res.url);
      else toast(res.error);
      const g = await guess;
      if (g.ok) {
        const e = g.estimate;
        setV((o) => ({ kcal: String(e.kcal), protein: String(e.proteinG), carbs: String(e.carbsG), fat: String(e.fatG), note: o.note || [e.name, e.note].filter(Boolean).join(". ").slice(0, 300) }));
        toast("Estimated from your photo. Check the numbers, then Save.");
      } else toast(g.error);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => Number(f.get(k) || 0);
    run(
      () => saveFood({
        id: entry?.id ?? null, date, slot: f.get("slot") as MealSlot, imageUrl, note: String(f.get("note") ?? ""),
        kcal: Math.round(n("kcal")), proteinG: n("protein"), carbsG: n("carbs"), fatG: n("fat"),
      }),
      onDone,
    );
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-muted text-sm text-muted focus-within:ring-2 focus-within:ring-accent">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="Meal photo" className="max-h-56 w-full object-cover" />
        ) : (
          <><Camera className="size-6" aria-hidden />{estimating ? "Estimating calories…" : uploading ? "Uploading…" : "Take or choose a photo (optional)"}</>
        )}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCopy}><Copy /> Copy prompt</Button>
        {imageUrl && <Button type="button" variant="ghost" onClick={() => setImageUrl(null)}>Remove photo</Button>}
      </div>
      <Field label="Meal slot">
        <Select name="slot" value={slot || entry?.slot || "Meal 1"} onChange={(e) => onSlot(e.target.value)}>
          {MEAL_SLOTS.map((s) => <option key={s}>{s}</option>)}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Calories (kcal)"><Input name="kcal" type="number" inputMode="numeric" min={0} max={10000} required value={v.kcal} onChange={set("kcal")} /></Field>
        <Field label="Protein (g)"><Input name="protein" type="number" inputMode="decimal" step="0.1" min={0} max={1000} value={v.protein} onChange={set("protein")} /></Field>
        <Field label="Carbs (g)"><Input name="carbs" type="number" inputMode="decimal" step="0.1" min={0} max={1000} value={v.carbs} onChange={set("carbs")} /></Field>
        <Field label="Fat (g)"><Input name="fat" type="number" inputMode="decimal" step="0.1" min={0} max={1000} value={v.fat} onChange={set("fat")} /></Field>
      </div>
      <Field label="Note"><Input name="note" maxLength={300} value={v.note} onChange={set("note")} /></Field>
      <Button type="submit" className="w-full" disabled={pending || uploading || estimating}>{estimating ? "Estimating calories…" : uploading ? "Uploading photo…" : "Save"}</Button>
    </form>
  );
}
