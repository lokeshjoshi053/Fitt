"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";

export type RingSpec = { label: string; value: number; target: number; unit: string; color: string };

/** Four concentric rings that fill on load. */
export function ConcentricRings({ rings, center }: { rings: RingSpec[]; center: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(t);
  }, []);
  const stroke = 11;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(100%,340px)]">
      <svg viewBox="0 0 200 200" className="size-full -rotate-90" role="img"
        aria-label={rings.map((r) => `${r.label} ${Math.round((r.value / r.target) * 100)}%`).join(", ")}>
        {rings.map((r, i) => {
          const radius = 90 - i * (stroke + 5);
          const c = 2 * Math.PI * radius;
          const pct = r.target > 0 ? Math.min(1, r.value / r.target) : 0;
          return (
            <g key={r.label}>
              <circle cx="100" cy="100" r={radius} fill="none" stroke="var(--track)" strokeWidth={stroke} />
              <circle
                cx="100" cy="100" r={radius} fill="none" stroke={r.color} strokeWidth={stroke} strokeLinecap="round"
                strokeDasharray={c} strokeDashoffset={c * (1 - (mounted ? pct : 0))}
                style={{
                  transition: `stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1) ${i * 0.12}s`,
                  opacity: pct === 0 ? 0 : 1,
                  filter: `drop-shadow(0 0 5px color-mix(in srgb, ${r.color} 55%, transparent))`,
                }}
              />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{center}</div>
    </div>
  );
}

export function RingLegend({ rings, extra }: { rings: RingSpec[]; extra?: ReactNode }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border lg:grid-cols-5">
      {rings.map((r) => (
        <div key={r.label} className="cell p-5">
          <dt className="eyebrow relative z-10 flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: r.color, boxShadow: `0 0 10px ${r.color}` }} aria-hidden /> {r.label}
          </dt>
          <dd className="relative z-10 mt-4">
            <span className="display num text-[clamp(2rem,3.4vw,3rem)]"><AnimatedNumber value={r.value} /></span>
            <span className="num ml-1 text-xs text-muted">/ {r.target.toLocaleString("en-IN")} {r.unit}</span>
          </dd>
        </div>
      ))}
      {extra}
    </dl>
  );
}
