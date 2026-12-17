import "server-only";
import { getDb, schema } from "@/db";

const s = schema;

export async function exportAll() {
  const db = getDb();
  return {
    app: "fittrack" as const,
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    settings: await db.select().from(s.settings),
    supplements: await db.select().from(s.supplements),
    routineItems: await db.select().from(s.routineItems),
    dailyChecks: await db.select().from(s.dailyChecks),
    customDayItems: await db.select().from(s.customDayItems),
    foodEntries: await db.select().from(s.foodEntries),
    favouriteMeals: await db.select().from(s.favouriteMeals),
    weights: await db.select().from(s.weights),
    dailyMetrics: await db.select().from(s.dailyMetrics),
    weeklyReports: await db.select().from(s.weeklyReports),
  };
}

export type Backup = Awaited<ReturnType<typeof exportAll>>;
