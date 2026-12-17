import {
  boolean, date, index, integer, jsonb, pgEnum, pgTable, real, serial, text, timestamp, uniqueIndex,
} from "drizzle-orm/pg-core";

export const itemType = pgEnum("item_type", ["supplement", "meal", "workout", "sleep", "water", "habit"]);
export const mealSlot = pgEnum("meal_slot", ["Pre-gym", "Meal 1", "Snack", "Meal 2", "Meal 3", "Other"]);

const day = (name: string) => date(name, { mode: "string" });
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const supplements = pgTable("supplements", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  brand: text("brand").notNull().default(""),
  dose: text("dose").notNull().default(""),
  timing: text("timing").notNull().default(""),
  purpose: text("purpose").notNull().default(""),
  caffeineMg: integer("caffeine_mg"),
  sodiumMg: integer("sodium_mg"),
  warning: text("warning").notNull().default(""),
  /** Logging more than this on one day raises a red banner. */
  maxPerDay: integer("max_per_day"),
});

export const routineItems = pgTable("routine_items", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  time: text("time").notNull(), // "HH:mm"
  type: itemType("type").notNull(),
  supplementId: integer("supplement_id").references(() => supplements.id, { onDelete: "set null" }),
  optional: boolean("optional").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  // Editing the routine must not rewrite past adherence, so items remember when they existed.
  addedOn: day("added_on").notNull(),
  removedOn: day("removed_on"),
});

export const dailyChecks = pgTable(
  "daily_checks",
  {
    id: serial("id").primaryKey(),
    date: day("date").notNull(),
    routineItemId: integer("routine_item_id").notNull().references(() => routineItems.id, { onDelete: "cascade" }),
    checkedAt: ts("checked_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("daily_checks_date_item").on(t.date, t.routineItemId)],
);

export const customDayItems = pgTable(
  "custom_day_items",
  {
    id: serial("id").primaryKey(),
    date: day("date").notNull(),
    label: text("label").notNull(),
    type: itemType("type").notNull(),
    supplementId: integer("supplement_id").references(() => supplements.id, { onDelete: "set null" }),
    checkedAt: ts("checked_at"),
  },
  (t) => [index("custom_day_items_date").on(t.date)],
);

export const foodEntries = pgTable(
  "food_entries",
  {
    id: serial("id").primaryKey(),
    date: day("date").notNull(),
    slot: mealSlot("slot").notNull(),
    imageUrl: text("image_url"),
    kcal: integer("kcal").notNull(),
    proteinG: real("protein_g").notNull().default(0),
    carbsG: real("carbs_g").notNull().default(0),
    fatG: real("fat_g").notNull().default(0),
    note: text("note").notNull().default(""),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("food_entries_date").on(t.date)],
);

export const favouriteMeals = pgTable("favourite_meals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slot: mealSlot("slot").notNull().default("Other"),
  kcal: integer("kcal").notNull(),
  proteinG: real("protein_g").notNull().default(0),
  carbsG: real("carbs_g").notNull().default(0),
  fatG: real("fat_g").notNull().default(0),
});

export const weights = pgTable("weights", {
  id: serial("id").primaryKey(),
  date: day("date").notNull().unique(),
  weightKg: real("weight_kg").notNull(),
  waistCm: real("waist_cm"),
  bodyFatPct: real("body_fat_pct"),
});

export const dailyMetrics = pgTable("daily_metrics", {
  date: day("date").primaryKey(),
  waterMl: integer("water_ml").notNull().default(0),
  steps: integer("steps"),
  bedTime: text("bed_time"),
  wakeTime: text("wake_time"),
  notes: text("notes").notNull().default(""),
});

export const weeklyReports = pgTable("weekly_reports", {
  id: serial("id").primaryKey(),
  weekStart: day("week_start").notNull().unique(),
  score: integer("score").notNull(),
  grade: text("grade").notNull(),
  payload: jsonb("payload").notNull(),
});

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  kcalTarget: integer("kcal_target").notNull().default(1850),
  proteinTarget: integer("protein_target").notNull().default(125),
  waterTargetMl: integer("water_target_ml").notNull().default(3000),
  stepsTarget: integer("steps_target").notNull().default(8000),
  sleepStart: text("sleep_start").notNull().default("03:00"),
  sleepEnd: text("sleep_end").notNull().default("10:30"),
  heightCm: real("height_cm").notNull().default(172),
  startWeightKg: real("start_weight_kg").notNull().default(87),
  goalWeightKg: real("goal_weight_kg").notNull().default(78),
  startDate: day("start_date").notNull(),
  dayStartHour: integer("day_start_hour").notNull().default(10),
  units: text("units").$type<"metric" | "imperial">().notNull().default("metric"),
});
