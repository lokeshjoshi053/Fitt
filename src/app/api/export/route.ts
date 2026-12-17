import { toCsv } from "@/lib/csv";
import { adherence } from "@/lib/score";
import { exportAll } from "@/server/backup";
import { getDaySummaries, getSettings, todayFor } from "@/server/data";

// A file download, not an API: all writes go through Server Actions.
export async function GET(req: Request) {
  const table = new URL(req.url).searchParams.get("table");
  const settings = await getSettings();
  const today = todayFor(settings);
  const file = (body: string, name: string, type: string) =>
    new Response(body, {
      headers: { "Content-Type": `${type}; charset=utf-8`, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
    });

  if (!table) return file(JSON.stringify(await exportAll()), `fittrack-${today}.json`, "application/json");

  if (table === "daily") {
    const data = await exportAll();
    const dates = [...data.dailyChecks, ...data.foodEntries, ...data.weights, ...data.dailyMetrics, ...data.customDayItems].map((r) => r.date);
    const from = [settings.startDate, ...dates].sort()[0]!;
    const days = await getDaySummaries(from, today, settings);
    return file(toCsv(days.map((d) => ({ ...d, routinePct: Math.round(adherence(d) * 100) }))), `fittrack-daily-${today}.csv`, "text/csv");
  }

  const data = await exportAll();
  const rows = data[table as keyof typeof data];
  if (!Array.isArray(rows)) return new Response("Unknown table", { status: 400 });
  return file(toCsv(rows), `fittrack-${table}-${today}.csv`, "text/csv");
}
