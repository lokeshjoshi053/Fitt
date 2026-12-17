"use client";

import { Download } from "lucide-react";
import { useRef } from "react";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { prettyDate } from "@/lib/dates";
import type { ReportPayload } from "@/lib/score";
import type { Units } from "@/lib/types";
import { fmtChange } from "@/lib/units";

const GRADE = { A: "text-accent border-accent", B: "text-workout border-workout", C: "text-warn border-warn", D: "text-danger border-danger" };
const FLAG = {
  green: { cls: "text-accent", text: "healthy pace" },
  amber: { cls: "text-warn", text: "outside the ideal pace" },
  red: { cls: "text-danger", text: "gaining, or losing too fast" },
};
const METRICS = [["routine", "Routine"], ["calories", "Calories"], ["protein", "Protein"], ["workouts", "Workouts"], ["sleep", "Sleep"]] as const;

export function ReportCard({ report, title, units, weekly = true }: { report: ReportPayload; title: string; units: Units; weekly?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const exportImage = async () => {
    try {
      const { toPng } = await import("html-to-image");
      const background = getComputedStyle(document.body).backgroundColor;
      const url = await toPng(ref.current!, { pixelRatio: 2, backgroundColor: background });
      const a = document.createElement("a");
      a.href = url;
      a.download = `fittrack-${title.toLowerCase().replace(/\W+/g, "-")}.png`;
      a.click();
    } catch {
      toast("Couldn't create the image.");
    }
  };
  const flag = weekly && report.flag ? FLAG[report.flag] : null;
  return (
    <Card className="p-0">
      <div ref={ref} className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">{title}</h2>
            <p className="text-xs text-muted">{prettyDate(report.start)} – {prettyDate(report.end)}</p>
            <p className="num mt-2 text-4xl font-bold">{report.score}<span className="text-base text-muted">/100</span></p>
          </div>
          <p className={cn("grid size-16 place-items-center rounded-2xl border-2 text-3xl font-bold", GRADE[report.grade])} aria-label={`Grade ${report.grade}`}>
            {report.grade}
          </p>
        </div>
        <p className="text-sm">
          Weight {weekly ? "vs last week" : "this month"}: <span className={cn("num font-bold", flag?.cls)}>{fmtChange(report.weightChange, units)}</span>
          {flag && <span className={flag.cls}> · {flag.text}</span>}
        </p>
        <dl className="grid grid-cols-5 gap-1 text-center">
          {METRICS.map(([k, label]) => (
            <div key={k}>
              <dd className="num text-sm font-bold">{Math.round(report.metrics[k] * 100)}%</dd>
              <dt className="text-[11px] text-muted">{label}</dt>
            </div>
          ))}
        </dl>
        {report.wins.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-accent">Wins</h3>
            <ul className="list-disc pl-4 text-sm">{report.wins.map((w) => <li key={w}>{w}</li>)}</ul>
          </div>
        )}
        {report.fixes.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-warn">Fix next</h3>
            <ul className="list-disc pl-4 text-sm">{report.fixes.map((w) => <li key={w}>{w}</li>)}</ul>
          </div>
        )}
        {weekly && report.stall && (
          <p className="rounded-xl border border-warn p-2 text-sm text-warn">
            Stalled for 2 weeks. Cut ~150 kcal or add 2,000 steps (one, not both).
          </p>
        )}
      </div>
      <div className="border-t border-border p-2">
        <Button variant="ghost" className="w-full" onClick={exportImage}><Download /> Export as image</Button>
      </div>
    </Card>
  );
}
