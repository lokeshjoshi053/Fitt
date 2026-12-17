export const ITEM_TYPES = ["supplement", "meal", "workout", "sleep", "water", "habit"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];
export const MEAL_SLOTS = ["Pre-gym", "Meal 1", "Snack", "Meal 2", "Meal 3", "Other"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];
export type Units = "metric" | "imperial";
export type ActionResult = { ok: true } | { ok: false; error: string };
