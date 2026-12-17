import { WeightView } from "@/components/weight-view";
import { daysBetween, shiftDate } from "@/lib/dates";
import { averageAt, goalEta } from "@/lib/stats";
import { getSettings, getWeights, todayFor } from "@/server/data";

export default async function WeightPage() {
  const [settings, weights] = await Promise.all([getSettings(), getWeights()]);
  const today = todayFor(settings);
  const last = weights.at(-1);
  // If there's been no weigh-in this week, fall back to the last week that has one.
  const current = averageAt(weights, today) ?? (last ? averageAt(weights, last.date) : null);
  const previous = averageAt(weights, shiftDate(today, -7));
  const thisWeek = averageAt(weights, today);
  return (
    <WeightView
      today={today}
      units={settings.units}
      weights={weights}
      startKg={settings.startWeightKg}
      goalKg={settings.goalWeightKg}
      current={current}
      change={thisWeek !== null && previous !== null ? thisWeek - previous : null}
      lost={current === null ? null : settings.startWeightKg - current}
      eta={goalEta(weights, settings.goalWeightKg, today)}
      enoughForEta={!!last && daysBetween(weights[0]!.date, last.date) >= 13}
    />
  );
}
