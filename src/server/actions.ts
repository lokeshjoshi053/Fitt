"use server";

import { del, put } from "@vercel/blob";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { minutesIntoDay } from "@/lib/dates";
import { ITEM_TYPES, MEAL_SLOTS, type ActionResult } from "@/lib/types";
import { getAllRoutineItems, getSettings, todayFor } from "./data";

const s = schema;

async function run<S extends z.ZodType>(
  validator: S,
  input: unknown,
  fn: (data: z.output<S>) => Promise<void>,
): Promise<ActionResult> {
  const parsed = validator.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `${issue?.path.join(".") || "Input"}: ${issue?.message}` };
  }
  try {
    await fn(parsed.data);
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Couldn't save. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const date = z.iso.date();
const id = z.number().int().positive();
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
const itemType = z.enum(ITEM_TYPES);
const slot = z.enum(MEAL_SLOTS);
const macro = z.number().min(0).max(1000);
const kcal = z.number().int().min(0).max(10000);

// ---------- Today ----------

export async function setCheck(input: { date: string; itemId: number; checked: boolean; at: string }) {
  return run(z.object({ date, itemId: id, checked: z.boolean(), at: z.iso.datetime() }), input, async (d) => {
    const db = getDb();
    if (!d.checked) {
      await db.delete(s.dailyChecks).where(and(eq(s.dailyChecks.date, d.date), eq(s.dailyChecks.routineItemId, d.itemId)));
      return;
    }
    // `at` is the tap time, so ticks queued offline keep their real timestamp.
    const at = new Date(Math.min(new Date(d.at).getTime(), Date.now()));
    await db.insert(s.dailyChecks).values({ date: d.date, routineItemId: d.itemId, checkedAt: at }).onConflictDoNothing();
  });
}

export async function setCustomCheck(input: { id: number; checked: boolean; at: string }) {
  return run(z.object({ id, checked: z.boolean(), at: z.iso.datetime() }), input, async (d) => {
    await getDb()
      .update(s.customDayItems)
      .set({ checkedAt: d.checked ? new Date(Math.min(new Date(d.at).getTime(), Date.now())) : null })
      .where(d.checked ? and(eq(s.customDayItems.id, d.id), isNull(s.customDayItems.checkedAt)) : eq(s.customDayItems.id, d.id));
  });
}

export async function addCustomItem(input: { label: string; type: string; supplementId: number | null }) {
  const v = z.object({ label: z.string().trim().min(1).max(120), type: itemType, supplementId: id.nullable() });
  return run(v, input, async (d) => {
    await getDb().insert(s.customDayItems).values({ ...d, date: todayFor(await getSettings()) });
  });
}

export async function deleteCustomItem(input: number) {
  return run(id, input, async (itemId) => {
    await getDb().delete(s.customDayItems).where(eq(s.customDayItems.id, itemId));
  });
}

async function upsertMetrics(day: string, values: Partial<typeof s.dailyMetrics.$inferInsert>) {
  await getDb().insert(s.dailyMetrics).values({ date: day, ...values }).onConflictDoUpdate({ target: s.dailyMetrics.date, set: values });
}

export async function addWater(input: number) {
  return run(z.number().int().min(-2000).max(2000), input, async (ml) => {
    const day = todayFor(await getSettings());
    const [row] = await getDb().select().from(s.dailyMetrics).where(eq(s.dailyMetrics.date, day));
    await upsertMetrics(day, { waterMl: Math.max(0, (row?.waterMl ?? 0) + ml) });
  });
}

export async function logSteps(input: number) {
  return run(z.number().int().min(0).max(100000), input, async (steps) => {
    await upsertMetrics(todayFor(await getSettings()), { steps });
  });
}

export async function logSleep(input: { date: string; bedTime: string; wakeTime: string }) {
  return run(z.object({ date, bedTime: hhmm, wakeTime: hhmm }), input, async ({ date: day, ...v }) => {
    await upsertMetrics(day, v);
  });
}

// ---------- Weight ----------

export async function logWeight(input: { date: string; weightKg: number; waistCm: number | null; bodyFatPct: number | null }) {
  const v = z.object({
    date,
    weightKg: z.number().min(30).max(300),
    waistCm: z.number().min(30).max(250).nullable(),
    bodyFatPct: z.number().min(2).max(70).nullable(),
  });
  return run(v, input, async (d) => {
    // Leaving waist or body fat blank keeps what was already saved for that day.
    const set = {
      weightKg: d.weightKg,
      ...(d.waistCm !== null && { waistCm: d.waistCm }),
      ...(d.bodyFatPct !== null && { bodyFatPct: d.bodyFatPct }),
    };
    await getDb().insert(s.weights).values(d).onConflictDoUpdate({ target: s.weights.date, set });
  });
}

export async function deleteWeight(input: number) {
  return run(id, input, async (rowId) => {
    await getDb().delete(s.weights).where(eq(s.weights.id, rowId));
  });
}

// ---------- Food ----------

const imageUrl = z
  .string()
  .max(900_000)
  .refine((u) => /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(u) || u.startsWith("data:image/"), "Invalid image");

export async function uploadPhoto(form: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const parsed = z
    .instanceof(File)
    .refine((f) => ["image/webp", "image/jpeg", "image/png"].includes(f.type), "Not an image")
    .refine((f) => f.size <= 600_000, "Image is too large")
    .safeParse(form.get("photo"));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const file = parsed.data;
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`food/meal.${file.type.split("/")[1]}`, file, { access: "public", addRandomSuffix: true });
      return { ok: true, url: blob.url };
    }
    if (process.env.VERCEL) return { ok: false, error: "Photo storage is not set up (BLOB_READ_WRITE_TOKEN)." };
    // Local development without Blob: keep the image inline.
    return { ok: true, url: `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}` };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Upload failed. Try again." };
  }
}

async function removeBlob(url: string | null) {
  if (!url?.startsWith("https://") || !process.env.BLOB_READ_WRITE_TOKEN) return;
  await del(url).catch((e) => console.error("Blob delete failed", e));
}

const food = z.object({
  id: id.nullable(),
  date,
  slot,
  kcal,
  proteinG: macro,
  carbsG: macro,
  fatG: macro,
  note: z.string().trim().max(300),
  imageUrl: imageUrl.nullable(),
});

export async function saveFood(input: z.input<typeof food>) {
  return run(food, input, async ({ id: entryId, ...d }) => {
    const db = getDb();
    if (entryId === null) {
      await db.insert(s.foodEntries).values(d);
      return;
    }
    const [old] = await db.select().from(s.foodEntries).where(eq(s.foodEntries.id, entryId));
    await db.update(s.foodEntries).set(d).where(eq(s.foodEntries.id, entryId));
    if (old && old.imageUrl !== d.imageUrl) await removeBlob(old.imageUrl);
  });
}

export async function deleteFood(input: number) {
  return run(id, input, async (entryId) => {
    const [row] = await getDb().delete(s.foodEntries).where(eq(s.foodEntries.id, entryId)).returning();
    if (row) await removeBlob(row.imageUrl);
  });
}

export async function saveFavourite(input: { name: string; slot: string; kcal: number; proteinG: number; carbsG: number; fatG: number }) {
  const v = z.object({ name: z.string().trim().min(1).max(80), slot, kcal, proteinG: macro, carbsG: macro, fatG: macro });
  return run(v, input, async (d) => {
    await getDb().insert(s.favouriteMeals).values(d);
  });
}

export async function logFavourite(input: { id: number; date: string; slot: string }) {
  return run(z.object({ id, date, slot }), input, async (d) => {
    const db = getDb();
    const [f] = await db.select().from(s.favouriteMeals).where(eq(s.favouriteMeals.id, d.id));
    if (!f) throw new Error("Favourite not found");
    await db.insert(s.foodEntries).values({
      date: d.date, slot: d.slot, kcal: f.kcal, proteinG: f.proteinG, carbsG: f.carbsG, fatG: f.fatG, note: f.name,
    });
  });
}

export async function deleteFavourite(input: number) {
  return run(id, input, async (favId) => {
    await getDb().delete(s.favouriteMeals).where(eq(s.favouriteMeals.id, favId));
  });
}

// ---------- Routine ----------

async function persistOrder(ids: number[]) {
  await getDb().transaction(async (tx) => {
    for (const [i, itemId] of ids.entries()) {
      await tx.update(s.routineItems).set({ sortOrder: i }).where(eq(s.routineItems.id, itemId));
    }
  });
}

const routine = z.object({
  id: id.nullable(),
  label: z.string().trim().min(1).max(160),
  time: hhmm,
  type: itemType,
  supplementId: id.nullable(),
  optional: z.boolean(),
});

export async function saveRoutineItem(input: z.input<typeof routine>) {
  return run(routine, input, async ({ id: itemId, ...d }) => {
    const db = getDb();
    const settings = await getSettings();
    const before = (await getAllRoutineItems()).filter((i) => i.removedOn === null);
    const old = before.find((i) => i.id === itemId);
    let savedId: number;
    if (itemId === null) {
      const [row] = await db.insert(s.routineItems).values({ ...d, addedOn: todayFor(settings) }).returning();
      savedId = row!.id;
    } else {
      await db.update(s.routineItems).set(d).where(eq(s.routineItems.id, itemId));
      savedId = itemId;
      if (old?.time === d.time) return; // keep the manual order
    }
    // New or re-timed items slot in after the last item at or before their time.
    const rest = before.filter((i) => i.id !== savedId);
    const mine = minutesIntoDay(d.time, settings.dayStartHour);
    const at = rest.findLastIndex((i) => minutesIntoDay(i.time, settings.dayStartHour) <= mine) + 1;
    const ids = rest.map((i) => i.id);
    ids.splice(at, 0, savedId);
    await persistOrder(ids);
  });
}

export async function removeRoutineItem(input: number) {
  return run(id, input, async (itemId) => {
    const today = todayFor(await getSettings());
    await getDb().update(s.routineItems).set({ removedOn: today }).where(eq(s.routineItems.id, itemId));
  });
}

export async function reorderRoutine(input: number[]) {
  return run(z.array(id).max(200), input, persistOrder);
}

// ---------- Supplements ----------

const mg = z.number().int().min(0).max(100000).nullable();
const supplement = z.object({
  id: id.nullable(),
  name: z.string().trim().min(1).max(100),
  brand: z.string().trim().max(100),
  dose: z.string().trim().max(100),
  timing: z.string().trim().max(100),
  purpose: z.string().trim().max(300),
  caffeineMg: mg,
  sodiumMg: mg,
  warning: z.string().trim().max(500),
  maxPerDay: z.number().int().min(1).max(20).nullable(),
});

export async function saveSupplement(input: z.input<typeof supplement>) {
  return run(supplement, input, async ({ id: suppId, ...d }) => {
    if (suppId === null) await getDb().insert(s.supplements).values(d);
    else await getDb().update(s.supplements).set(d).where(eq(s.supplements.id, suppId));
  });
}

export async function deleteSupplement(input: number) {
  return run(id, input, async (suppId) => {
    await getDb().delete(s.supplements).where(eq(s.supplements.id, suppId));
  });
}

// ---------- Settings ----------

const settingsInput = z.object({
  kcalTarget: z.number().int().min(800).max(6000),
  proteinTarget: z.number().int().min(20).max(400),
  waterTargetMl: z.number().int().min(500).max(8000),
  stepsTarget: z.number().int().min(500).max(50000),
  sleepStart: hhmm,
  sleepEnd: hhmm,
  heightCm: z.number().min(100).max(250),
  startWeightKg: z.number().min(30).max(300),
  goalWeightKg: z.number().min(30).max(300),
  startDate: date,
  dayStartHour: z.number().int().min(0).max(23),
  units: z.enum(["metric", "imperial"]),
});

export async function saveSettings(input: z.input<typeof settingsInput>) {
  return run(settingsInput, input, async (d) => {
    const old = await getSettings();
    const db = getDb();
    await db.update(s.settings).set(d).where(eq(s.settings.id, 1));
    // Week boundaries move with the start date, so stored reports no longer line up.
    if (old.startDate !== d.startDate) {
      await db.delete(s.weeklyReports);
      // Items that existed from the start keep applying from the new start.
      // A future start date must not hide the routine from Today, so items never start later than today.
      const today = todayFor(old);
      const clamp = (date: string) => (date < today ? date : today);
      await db
        .update(s.routineItems)
        .set({ addedOn: clamp(d.startDate) })
        .where(inArray(s.routineItems.addedOn, [old.startDate, clamp(old.startDate)]));
    }
  });
}

export async function recalculateReports() {
  return run(z.undefined(), undefined, async () => {
    await getDb().delete(s.weeklyReports);
  });
}
