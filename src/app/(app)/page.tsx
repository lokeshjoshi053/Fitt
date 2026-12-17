import Link from "next/link";
import { ReportCard } from "@/components/report-card";
import { TodayView } from "@/components/today/today-view";
import { getToday, getWeeklyReports, waterInLabel } from "@/server/data";

export default async function TodayPage() {
  const d = await getToday();
  const [latest] = await getWeeklyReports(d.settings);
  return (
    <TodayView
      key={d.today}
      today={d.today}
      dayNumber={d.dayNumber}
      streak={d.streak}
      dayStartHour={d.settings.dayStartHour}
      units={d.settings.units}
      targets={{ kcal: d.settings.kcalTarget, protein: d.settings.proteinTarget, water: d.settings.waterTargetMl, steps: d.settings.stepsTarget }}
      sleep={{ start: d.settings.sleepStart, end: d.settings.sleepEnd }}
      items={d.items.map((i) => ({
        id: i.id, label: i.label, time: i.time, type: i.type, optional: i.optional, supplementId: i.supplementId,
        water: i.type === "water" ? waterInLabel(i.label) : 0,
      }))}
      intakeItems={d.allItems.map((i) => ({ id: i.id, supplementId: i.supplementId }))}
      supplements={d.supplements}
      checks={d.checks.map((c) => ({ itemId: c.routineItemId, at: c.checkedAt.toISOString() }))}
      custom={d.custom.map((c) => ({ id: c.id, label: c.label, type: c.type, supplementId: c.supplementId, at: c.checkedAt?.toISOString() ?? null }))}
      eaten={{ kcal: d.summary.kcal ?? 0, protein: Math.round(d.summary.protein ?? 0) }}
      manualWaterMl={d.manualWaterMl}
      steps={d.summary.steps}
      lastWeightKg={d.lastWeightKg}
      now={new Date().toISOString()}
      banner={
        latest && (
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-sm">
              <span className="font-semibold">Week {latest.week} report</span>
              <span className="num">{latest.score}/100 · {latest.grade}</span>
            </summary>
            <div className="mt-2 space-y-2">
              <ReportCard report={latest} title={`Week ${latest.week}`} units={d.settings.units} />
              <Link href="/reports" className="block py-2 text-center text-sm text-accent underline">All reports</Link>
            </div>
          </details>
        )
      }
    />
  );
}
