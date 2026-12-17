import { Dashboard } from "@/components/dashboard/dashboard";
import type { View } from "@/lib/period";
import { getProgressData } from "@/server/analytics";
import { getSettings, todayFor } from "@/server/data";

const VIEWS: View[] = ["week", "month", "30d", "90d", "all", "custom"];
const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

export default async function ProgressPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const view = VIEWS.find((v) => v === sp.view) ?? "week";
  const data = await getProgressData({
    view,
    offset: Math.max(-500, Math.min(0, Math.trunc(Number(sp.offset) || 0))),
    compare: sp.compare === "1",
    from: isDate(sp.from) ? sp.from : undefined,
    to: isDate(sp.to) ? sp.to : undefined,
  });
  return <Dashboard data={data} today={todayFor(await getSettings())} />;
}
