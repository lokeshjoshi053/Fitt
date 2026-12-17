import { istClock, minutesIntoDay } from "./dates";

export const CAFFEINE_LIMIT_MG = 400;
export const CAFFEINE_CUTOFF = "21:00";

export type Intake = {
  supplementId: number;
  name: string;
  caffeineMg: number | null;
  maxPerDay: number | null;
  checkedAt: Date;
};

export function caffeineSummary(intakes: Intake[], dayStartHour: number) {
  const totalMg = intakes.reduce((sum, i) => sum + (i.caffeineMg ?? 0), 0);
  const alerts: string[] = [];
  if (totalMg > CAFFEINE_LIMIT_MG) {
    alerts.push(`Caffeine is ${totalMg} mg today, over the ${CAFFEINE_LIMIT_MG} mg limit. Take no more today.`);
  }
  const cutoff = minutesIntoDay(CAFFEINE_CUTOFF, dayStartHour);
  const late = intakes.filter(
    (i) => (i.caffeineMg ?? 0) > 0 && minutesIntoDay(istClock(i.checkedAt), dayStartHour) >= cutoff,
  );
  if (late.length > 0) {
    alerts.push(`Caffeine logged after 9:00 PM: ${[...new Set(late.map((i) => i.name))].join(", ")}.`);
  }
  const counts = new Map<number, { name: string; n: number; max: number }>();
  for (const i of intakes) {
    if (i.maxPerDay == null) continue;
    const c = counts.get(i.supplementId) ?? { name: i.name, n: 0, max: i.maxPerDay };
    c.n += 1;
    counts.set(i.supplementId, c);
  }
  for (const c of counts.values()) {
    if (c.n > c.max) {
      alerts.push(
        `${c.name} logged ${c.n} times today (maximum ${c.max}). If you have chest pain, palpitations or a severe headache, get medical help now.`,
      );
    }
  }
  return { totalMg, alerts };
}
