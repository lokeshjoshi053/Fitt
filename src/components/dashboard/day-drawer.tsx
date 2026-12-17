"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { tint, TYPE_META } from "@/lib/colors";
import { formatTime, prettyDate } from "@/lib/dates";
import type { Units } from "@/lib/types";
import { fmtWeight } from "@/lib/units";
import type { DayDetail } from "@/server/analytics";

export function DayDrawer({ detail, dates, units, onClose, onGo }: {
  detail: DayDetail | null; dates: string[]; units: Units; onClose: () => void; onGo: (date: string) => void;
}) {
  const i = detail ? dates.indexOf(detail.date) : -1;
  const stat = (label: string, value: string) => (
    <div className="rounded-2xl bg-fg/[0.05] p-3">
      <dt className="eyebrow">{label}</dt>
      <dd className="num mt-1 text-base font-semibold">{value}</dd>
    </div>
  );
  return (
    <Sheet open={detail !== null} onOpenChange={(o) => !o && onClose()} title={detail ? prettyDate(detail.date, "EEEE, d MMMM") : ""} wide>
      {detail && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <p className="display num text-5xl">{detail.pct}<span className="text-xl text-muted">%</span>
              <span className="ml-3 text-sm font-normal tracking-normal text-muted">{detail.done} of {detail.total} done</span>
            </p>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" disabled={i <= 0} onClick={() => onGo(dates[i - 1]!)} aria-label="Previous day"><ChevronLeft /></Button>
              <Button variant="outline" size="icon" disabled={i < 0 || i >= dates.length - 1} onClick={() => onGo(dates[i + 1]!)} aria-label="Next day"><ChevronRight /></Button>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-2">
            {stat("Calories", detail.kcal === null ? "–" : `${detail.kcal}`)}
            {stat("Protein", detail.protein === null ? "–" : `${Math.round(detail.protein)} g`)}
            {stat("Water", `${(detail.waterMl / 1000).toFixed(1)} L`)}
            {stat("Steps", detail.steps === null ? "–" : detail.steps.toLocaleString("en-IN"))}
            {stat("Sleep", detail.sleep ? `${detail.sleep.hours.toFixed(1)} h` : "–")}
            {stat("Weight", fmtWeight(detail.weightKg, units))}
          </dl>
          {detail.caffeineMg > 0 && <p className="text-sm text-muted">Caffeine <span className="num font-semibold text-fg">{detail.caffeineMg} mg</span></p>}
          {detail.meals.length > 0 && (
            <section>
              <h3 className="eyebrow mb-2">Meals</h3>
              <ul className="space-y-1 text-sm">
                {detail.meals.map((m, k) => (
                  <li key={k} className="flex justify-between gap-2"><span>{m.slot}{m.note ? <span className="text-muted"> · {m.note}</span> : null}</span><span className="num shrink-0">{m.kcal} kcal · {Math.round(m.protein)} g</span></li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h3 className="eyebrow mb-2">Done ({detail.ticked.length})</h3>
            {detail.ticked.length === 0 ? <p className="text-sm text-muted">Nothing ticked.</p> : (
              <ul className="space-y-1.5">
                {detail.ticked.map((t, k) => {
                  const { icon: Icon, color } = TYPE_META[t.type];
                  return (
                    <li key={k} className="flex items-center gap-2 text-sm">
                      <span className="grid size-6 shrink-0 place-items-center rounded-lg" style={{ background: tint(color), color }}><Icon className="size-3.5" /></span>
                      <span className="min-w-0 flex-1 truncate">{t.label}</span>
                      <span className="num text-xs text-muted">{formatTime(t.time)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {detail.missed.length > 0 && (
            <section>
              <h3 className="eyebrow mb-2 !text-warn">Missed ({detail.missed.length})</h3>
              <ul className="space-y-1 text-sm text-muted">{detail.missed.map((m, k) => <li key={k}>{m.label}</li>)}</ul>
            </section>
          )}
        </div>
      )}
    </Sheet>
  );
}
