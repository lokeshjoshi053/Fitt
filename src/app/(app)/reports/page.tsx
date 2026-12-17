import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ReportCard } from "@/components/report-card";
import { RecalculateButton } from "@/components/recalculate-button";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Empty } from "@/components/ui/card";
import { prettyDate, shiftDate } from "@/lib/dates";
import { fmtChange } from "@/lib/units";
import { getMonthlyReports, getSettings, getWeeklyReports } from "@/server/data";

export default async function ReportsPage() {
  const settings = await getSettings();
  const [weekly, monthly] = await Promise.all([getWeeklyReports(settings), getMonthlyReports(settings)]);
  const month = (m: string) => prettyDate(`${m}-01`, "MMMM yyyy");
  return (
    <div className="space-y-4">
      <PageHeader title="Reports" sub="Weekly and monthly results" right={weekly.length ? <RecalculateButton /> : undefined} />
      {weekly.length === 0 && (
        <Card>
          <Empty
            text={`Your first weekly report appears on ${prettyDate(shiftDate(settings.startDate, 7), "EEEE d MMM")}.`}
            action={<Button asChild><Link href="/">Back to Today</Link></Button>}
          />
        </Card>
      )}
      {monthly.length > 1 && (
        <Card>
          <CardTitle>Month vs month</CardTitle>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr><th className="py-1">Month</th><th>Score</th><th>Weight</th><th>kcal</th><th>Protein</th></tr>
            </thead>
            <tbody className="num divide-y divide-border">
              {monthly.map((m) => (
                <tr key={m.month}>
                  <td className="py-1 font-sans">{prettyDate(`${m.month}-01`, "MMM yy")}</td>
                  <td>{m.score}</td>
                  <td>{fmtChange(m.weightChange, settings.units)}</td>
                  <td>{m.avgKcal === null ? "–" : Math.round(m.avgKcal)}</td>
                  <td>{m.avgProtein === null ? "–" : `${Math.round(m.avgProtein)} g`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {monthly.map((m) => <ReportCard key={m.month} report={m} title={month(m.month)} units={settings.units} weekly={false} />)}
      {weekly.map((r) => <ReportCard key={r.start} report={r} title={`Week ${r.week}`} units={settings.units} />)}
    </div>
  );
}
