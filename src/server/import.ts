"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { ITEM_TYPES, MEAL_SLOTS, type ActionResult } from "@/lib/types";

const s = schema;
const id = z.number().int().positive();
const day = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const stamp = z.iso.datetime().transform((v) => new Date(v));
const int = z.number().int();
const num = z.number();
const text = z.string().max(2000);
const type = z.enum(ITEM_TYPES);
const slot = z.enum(MEAL_SLOTS);

const backup = z.object({
  app: z.literal("fittrack"),
  version: z.literal(1),
  settings: z.array(z.object({
    id: z.literal(1), kcalTarget: int.positive(), proteinTarget: int.positive(), waterTargetMl: int.positive(), stepsTarget: int.positive(),
    sleepStart: time, sleepEnd: time, heightCm: num, startWeightKg: num, goalWeightKg: num, startDate: day,
    dayStartHour: int.min(0).max(23), units: z.enum(["metric", "imperial"]),
  })).length(1),
  supplements: z.array(z.object({
    id, name: text, brand: text, dose: text, timing: text, purpose: text, caffeineMg: int.nullable(), sodiumMg: int.nullable(),
    warning: text, maxPerDay: int.nullable(),
  })),
  routineItems: z.array(z.object({
    id, label: text, time, type, supplementId: id.nullable(), optional: z.boolean(), sortOrder: int, active: z.boolean(),
    addedOn: day, removedOn: day.nullable(),
  })),
  dailyChecks: z.array(z.object({ id, date: day, routineItemId: id, checkedAt: stamp })),
  customDayItems: z.array(z.object({ id, date: day, label: text, type, supplementId: id.nullable(), checkedAt: stamp.nullable() })),
  foodEntries: z.array(z.object({
    id, date: day, slot, imageUrl: z.string().regex(/^(https:\/\/|data:image\/)/).nullable(), kcal: int, proteinG: num, carbsG: num,
    fatG: num, note: text, createdAt: stamp,
  })),
  favouriteMeals: z.array(z.object({ id, name: text, slot, kcal: int, proteinG: num, carbsG: num, fatG: num })),
  weights: z.array(z.object({ id, date: day, weightKg: num, waistCm: num.nullable(), bodyFatPct: num.nullable() })),
  dailyMetrics: z.array(z.object({
    date: day, waterMl: int, steps: int.nullable(), bedTime: time.nullable(), wakeTime: time.nullable(), notes: text,
  })),
  weeklyReports: z.array(z.object({ id, weekStart: day, score: int, grade: text, payload: z.record(z.string(), z.unknown()) })),
});

/** Replaces all data with the backup, all or nothing. */
export async function importBackup(json: string): Promise<ActionResult> {
  let raw: unknown;
  try {
    raw = JSON.parse(z.string().max(4_000_000).parse(json));
  } catch {
    return { ok: false, error: "That isn't a readable JSON file under 4 MB." };
  }
  const parsed = backup.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `Not a FitTrack backup (${issue?.path.join(".")}: ${issue?.message})` };
  }
  const d = parsed.data;
  // Parents before children; deletes run in reverse.
  const tables = [
    [s.settings, d.settings], [s.supplements, d.supplements], [s.routineItems, d.routineItems], [s.dailyChecks, d.dailyChecks],
    [s.customDayItems, d.customDayItems], [s.foodEntries, d.foodEntries], [s.favouriteMeals, d.favouriteMeals],
    [s.weights, d.weights], [s.dailyMetrics, d.dailyMetrics], [s.weeklyReports, d.weeklyReports],
  ] as const;
  try {
    await getDb().transaction(async (tx) => {
      for (const [table] of [...tables].reverse()) await tx.delete(table);
      for (const [table, rows] of tables) {
        for (let i = 0; i < rows.length; i += 500) await tx.insert(table).values(rows.slice(i, i + 500) as never);
      }
      for (const name of ["supplements", "routine_items", "daily_checks", "custom_day_items", "food_entries", "favourite_meals", "weights", "weekly_reports"]) {
        await tx.execute(
          sql`select setval(pg_get_serial_sequence(${name}, 'id'), coalesce((select max(id) from ${sql.identifier(name)}), 0) + 1, false)`,
        );
      }
    });
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Import failed; your existing data is unchanged." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
