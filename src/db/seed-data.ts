import type { ItemType } from "@/lib/types";

type Supp = {
  key: string; name: string; brand: string; dose: string; timing: string; purpose: string;
  caffeineMg?: number; sodiumMg?: number; warning?: string; maxPerDay?: number;
};

export const SUPPLEMENTS: Supp[] = [
  { key: "creatine", name: "Creatine Monohydrate", brand: "C9", dose: "3 g", timing: "10:45 AM, before gym", purpose: "Strength and muscle retention" },
  {
    key: "spider", name: "Black Spider 25", brand: "Cloma Pharma", dose: "1 capsule max", timing: "11:00 AM", purpose: "Stimulant fat burner",
    caffeineMg: 265, maxPerDay: 1,
    warning:
      "Sold as containing ephedra plus about 265 mg caffeine. Ephedra is linked to heart attack and stroke, especially with exercise. Check the label and ask a doctor before taking it. Max 1 capsule, before noon. Stop if chest pain, palpitations, severe headache or BP > 140/90.",
  },
  { key: "whey", name: "Whey Fusion Ripped", brand: "Muscle Science", dose: "1 scoop", timing: "12:45 PM, after gym", purpose: "30 g protein, 154 kcal", caffeineMg: 10, warning: "Caffeine (from coffee bean extract) is an estimate." },
  { key: "cqr", name: "CQR Plus ACV tablet", brand: "Plix", dose: "1 effervescent tablet", timing: "1:30 PM, before Meal 1", purpose: "Apple cider vinegar", sodiumMg: 94 },
  { key: "vitalize", name: "Vitalize multivitamin", brand: "Fast&Up", dose: "1 effervescent tablet", timing: "1:30 PM, with Meal 1", purpose: "Vitamins and minerals", sodiumMg: 248 },
  { key: "neuro", name: "Energy & Focus mint", brand: "Neuro", dose: "1 mint", timing: "4:00 PM", purpose: "Focus", caffeineMg: 40 },
  { key: "bluetea", name: "Blue Tea", brand: "", dose: "1 cup", timing: "4:00 PM and 9:00 PM", purpose: "Butterfly pea infusion" },
  { key: "shilajit", name: "Shilajit gummies", brand: "", dose: "2 gummies", timing: "8:30 PM, after meal", purpose: "General wellness" },
  { key: "mag", name: "Tri-Magnesium Plus", brand: "Plix", dose: "2", timing: "11:30 PM", purpose: "Magnesium, sleep support" },
  { key: "melatonin", name: "Melatonin", brand: "Fast&Up", dose: "≤2.5 mg", timing: "1:30 AM, only if needed", purpose: "Sleep onset", sodiumMg: 112, warning: "Optional. Do not exceed 2.5 mg." },
];

type Item = [time: string, label: string, type: ItemType, supplement?: string, optional?: boolean];

export const ROUTINE: Item[] = [
  ["10:30", "Wake up on time", "sleep"],
  ["10:30", "500 ml water", "water"],
  ["10:35", "10 min outside in daylight", "habit"],
  ["10:45", "Pre-gym snack: banana/apple + 150 g curd", "meal"],
  ["10:45", "Creatine 3 g (C9 Creatine Monohydrate)", "supplement", "creatine"],
  ["11:00", "Black Spider 25 — 1 capsule max", "supplement", "spider"],
  ["11:30", "Light gym: warm-up, 30–35 min circuit, 10–15 min incline walk", "workout"],
  ["12:45", "Whey protein, 1 scoop (Muscle Science Whey Fusion Ripped)", "supplement", "whey"],
  ["13:30", "Plix CQR Plus ACV tablet in water, before Meal 1", "supplement", "cqr"],
  ["13:30", "Meal 1: 2 chillas with 50 g paneer + 150 g curd", "meal"],
  ["13:30", "Fast&Up Vitalize multivitamin", "supplement", "vitalize"],
  ["16:00", "Neuro Energy & Focus mint", "supplement", "neuro"],
  ["16:00", "Blue Tea, cup 1", "supplement", "bluetea"],
  ["17:30", "Snack: 30 g roasted chana + buttermilk", "meal"],
  ["20:30", "Meal 2: 2 phulkas, dal, soya-chunk sabzi, salad", "meal"],
  ["20:30", "Shilajit gummies x2 (after meal)", "supplement", "shilajit"],
  ["21:00", "Caffeine cut-off respected", "habit"],
  ["21:00", "Blue Tea, cup 2", "supplement", "bluetea"],
  ["21:30", "20 min walk", "workout"],
  ["23:30", "Meal 3: 125 g tofu/low-fat paneer bhurji + sabzi, no roti", "meal"],
  ["23:30", "Plix Tri-Magnesium Plus x2", "supplement", "mag"],
  ["01:30", "Screens dim / wind-down", "sleep"],
  ["01:30", "Fast&Up Melatonin (≤2.5 mg, only if needed)", "supplement", "melatonin", true],
  ["03:00", "Lights out", "sleep"],
];
