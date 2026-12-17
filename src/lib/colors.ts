import { Droplets, Dumbbell, Moon, Pill, Sparkles, Utensils, type LucideIcon } from "lucide-react";
import type { ItemType } from "./types";

export const TYPE_META: Record<ItemType, { label: string; plural: string; icon: LucideIcon; text: string; color: string }> = {
  supplement: { label: "Supplement", plural: "Supplements", icon: Pill, text: "text-supplement", color: "var(--supplement)" },
  meal: { label: "Meal", plural: "Meals", icon: Utensils, text: "text-meal", color: "var(--meal)" },
  workout: { label: "Workout", plural: "Workout", icon: Dumbbell, text: "text-workout", color: "var(--workout)" },
  sleep: { label: "Sleep", plural: "Sleep", icon: Moon, text: "text-sleep", color: "var(--sleep)" },
  water: { label: "Water", plural: "Water", icon: Droplets, text: "text-water", color: "var(--water)" },
  habit: { label: "Habit", plural: "Habits", icon: Sparkles, text: "text-habit", color: "var(--habit)" },
};

export const tint = (color: string, pct = 14) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
