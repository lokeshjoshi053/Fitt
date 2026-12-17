"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";

/** Minimal trend line. Days with no data are skipped, not drawn as zero. */
export function Sparkline({ data, color = "var(--accent)", height = 40 }: { data: (number | null)[]; color?: string; height?: number }) {
  const id = useId();
  const reduce = useReducedMotion();
  const pts = data.flatMap((v, i) => (v === null ? [] : [{ i, v }]));
  if (pts.length < 2) return <div className="h-10 border-b border-dashed border-border" aria-hidden />;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const span = max - min || 1;
  const x = (i: number) => (data.length === 1 ? 50 : (i / (data.length - 1)) * 100);
  const y = (v: number) => 4 + (1 - (v - min) / span) * (height - 8);
  const line = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(2)} ${y(p.v).toFixed(2)}`).join(" ");
  const area = `${line} L${x(pts.at(-1)!.i)} ${height} L${x(pts[0]!.i)} ${height} Z`;
  const last = pts.at(-1)!;
  return (
    <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full overflow-visible" style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <motion.path
        d={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
        initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
      />
      <circle cx={x(last.i)} cy={y(last.v)} r="2" fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
