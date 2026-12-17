import { z } from "zod";
import { FoodView } from "@/components/food-view";
import { getFoodDay, getSettings, todayFor } from "@/server/data";

export default async function FoodPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const settings = await getSettings();
  const today = todayFor(settings);
  const parsed = z.iso.date().safeParse((await searchParams).date);
  const date = parsed.success && parsed.data <= today ? parsed.data : today;
  const { entries, favourites } = await getFoodDay(date);
  return (
    <FoodView
      key={date} date={date} today={today} entries={entries} favourites={favourites}
      targets={{ kcal: settings.kcalTarget, protein: settings.proteinTarget }}
    />
  );
}
