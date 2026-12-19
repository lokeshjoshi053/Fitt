"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { ReactNode } from "react";

/** Oversized title that condenses into a glass bar as you scroll. */
export function PageHeader({ title, sub, right, eyebrow }: { title: string; sub?: ReactNode; right?: ReactNode; eyebrow?: string }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const scale = useTransform(scrollY, [0, 160], [1, 0.46]);
  const height = useTransform(scrollY, [0, 160], [sub ? 188 : 160, 76]);
  const bar = useTransform(scrollY, [30, 150], [0, 1]);
  const fade = useTransform(scrollY, [0, 80], [1, 0]);
  return (
    <motion.header
      style={reduce ? undefined : { height }}
      className="sticky top-0 z-20 -mx-4 mb-8 flex items-end justify-between gap-3 overflow-hidden px-4 pb-3 md:-mx-10 md:px-10"
    >
      <motion.div aria-hidden className="glass absolute inset-0 -z-10 border-x-0 border-t-0" style={{ opacity: reduce ? 1 : bar }} />
      <div className="min-w-0">
        {eyebrow && <motion.p className="eyebrow mb-1" style={reduce ? undefined : { opacity: fade }}>{eyebrow}</motion.p>}
        <motion.h1
          className="font-bold leading-[0.88] tracking-[-0.06em]"
          style={{ fontSize: "clamp(3.25rem, 8.5vw, 7rem)", transformOrigin: "left bottom", scale: reduce ? 1 : scale }}
        >
          {title}
        </motion.h1>
        {sub && <motion.p className="mt-2 line-clamp-2 text-sm text-muted" style={reduce ? undefined : { opacity: fade }}>{sub}</motion.p>}
      </div>
      {right}
    </motion.header>
  );
}
