"use client";

import { useReducedMotion } from "motion/react";
import { useId } from "react";
import {
  Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatTime, prettyDate } from "@/lib/dates";

const axis = { stroke: "var(--muted)", fontSize: 11, tickLine: false, axisLine: false } as const;
const tooltip = {
  contentStyle: {
    background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14, color: "var(--fg)", fontSize: 12,
    boxShadow: "0 12px 32px -8px rgb(0 0 0 / 0.35)", padding: "8px 12px",
  },
  itemStyle: { color: "var(--fg)", padding: 0 },
  labelStyle: { color: "var(--muted)", marginBottom: 2 },
  cursor: { fill: "color-mix(in srgb, var(--fg) 6%, transparent)", stroke: "var(--border)" },
} as const;
const day = (d: string) => prettyDate(d, "d MMM");
const label = (d: unknown) => prettyDate(String(d), "EEE d MMM");

/** One legend style for every chart that needs one. */
export function Legend({ items }: { items: { label: string; color: string; mark: "dot" | "line" | "dash" }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={i.mark === "dot" ? "size-2 rounded-full" : "w-4 border-t-2"}
            style={i.mark === "dot" ? { background: i.color } : { borderColor: i.color, borderStyle: i.mark === "dash" ? "dashed" : "solid" }}
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export function WeightChart({ data, goal, unit, dots = true, height = 240 }: {
  data: { date: string; weight: number; avg: number }[]; goal: number; unit: string; dots?: boolean; height?: number;
}) {
  const id = useId();
  const animate = !useReducedMotion();
  return (
    <figure>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--accent)" stopOpacity={0.28} />
              <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={day} minTickGap={32} {...axis} />
          <YAxis domain={[(min: number) => Math.floor(Math.min(min, goal) - 1), (max: number) => Math.ceil(max + 1)]} allowDecimals={false} {...axis} />
          <Tooltip {...tooltip} labelFormatter={label} formatter={(v) => `${Number(v).toFixed(1)} ${unit}`} />
          <ReferenceLine y={goal} stroke="var(--muted)" strokeDasharray="5 4" />
          <Area dataKey="avg" stroke="none" fill={`url(#${id})`} isAnimationActive={animate} tooltipType="none" />
          {dots && <Scatter dataKey="weight" name="Daily" fill="var(--muted)" isAnimationActive={animate} />}
          <Line dataKey="avg" name="7-day average" stroke="var(--accent)" strokeWidth={2.5} dot={data.length === 1} isAnimationActive={animate} animationDuration={900} />
        </ComposedChart>
      </ResponsiveContainer>
      <Legend
        items={[
          ...(dots ? [{ label: "Daily", color: "var(--muted)", mark: "dot" as const }] : []),
          { label: "7-day average", color: "var(--accent)", mark: "line" },
          { label: `Goal ${goal.toFixed(1)} ${unit}`, color: "var(--muted)", mark: "dash" },
        ]}
      />
    </figure>
  );
}

export function DayBars({ data, target, color, unit, targetLabel, onPick }: {
  data: { date: string; value: number | null }[]; target: number; color: string; unit: string; targetLabel: string; onPick?: (date: string) => void;
}) {
  const animate = !useReducedMotion();
  return (
    <figure>
      <ResponsiveContainer width="100%" height={190}>
        <BarChart
          data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap={2}
          onClick={(s) => { const d = (s as { activeLabel?: string } | null)?.activeLabel; if (d && onPick) onPick(d); }}
        >
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={day} minTickGap={32} {...axis} />
          <YAxis domain={[0, (max: number) => Math.ceil(Math.max(max, target) * 1.1)]} {...axis} />
          <Tooltip {...tooltip} labelFormatter={label} formatter={(v) => [`${Math.round(Number(v))} ${unit}`, ""]} separator="" />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={26} isAnimationActive={animate} animationDuration={800} style={onPick ? { cursor: "pointer" } : undefined} />
          <ReferenceLine y={target} stroke="var(--fg)" strokeOpacity={0.55} strokeDasharray="5 4" />
        </BarChart>
      </ResponsiveContainer>
      <Legend items={[{ label: targetLabel, color: "var(--fg)", mark: "dash" }]} />
    </figure>
  );
}

/** Offsets are minutes after noon, so a night reads top (bed) to bottom (wake). */
const clock = (offset: number) => {
  const m = (offset + 720) % 1440;
  return formatTime(`${Math.floor(m / 60)}:${m % 60}`);
};

export function SleepChart({ data, band }: { data: { date: string; range: [number, number] | null }[]; band: [number, number] }) {
  const animate = !useReducedMotion();
  const all = [...data.flatMap((d) => d.range ?? []), ...band];
  const domain: [number, number] = [Math.floor(Math.min(...all) / 120) * 120, Math.ceil(Math.max(...all) / 120) * 120];
  const ticks = Array.from({ length: (domain[1] - domain[0]) / 120 + 1 }, (_, i) => domain[0] + i * 120);
  return (
    <figure>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={day} minTickGap={32} {...axis} />
          <YAxis domain={domain} ticks={ticks} reversed tickFormatter={clock} width={60} {...axis} />
          <ReferenceArea y1={band[0]} y2={band[1]} fill="var(--sleep)" fillOpacity={0.14} />
          <Tooltip {...tooltip} labelFormatter={label} separator=""
            formatter={(v) => { const [a, b] = v as unknown as [number, number]; return [`${clock(a)} – ${clock(b)}`, ""]; }} />
          <Bar dataKey="range" fill="var(--sleep)" radius={6} maxBarSize={14} isAnimationActive={animate} animationDuration={800} />
        </BarChart>
      </ResponsiveContainer>
      <Legend items={[{ label: `Target ${clock(band[0])} – ${clock(band[1])} (shaded)`, color: "var(--sleep)", mark: "line" }]} />
    </figure>
  );
}

export function ScoreTrend({ data }: { data: { label: string; score: number }[] }) {
  const animate = !useReducedMotion();
  return (
    <figure>
      <ResponsiveContainer width="100%" height={190}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" {...axis} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 70, 85, 100]} {...axis} />
          <Tooltip {...tooltip} formatter={(v) => [`${v} / 100`, ""]} separator="" />
          <ReferenceLine y={85} stroke="var(--accent)" strokeOpacity={0.5} strokeDasharray="5 4" />
          <Line dataKey="score" stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--card)", stroke: "var(--accent)", strokeWidth: 2 }} isAnimationActive={animate} animationDuration={900} />
        </LineChart>
      </ResponsiveContainer>
      <Legend items={[{ label: "Weekly score", color: "var(--accent)", mark: "line" }, { label: "Grade A line (85)", color: "var(--accent)", mark: "dash" }]} />
    </figure>
  );
}
