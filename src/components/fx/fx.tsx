"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

/**
 * Ambient light, scroll progress, cursor ring, panel spotlight and magnetic buttons.
 * Decorative only: nothing here changes content or behaviour.
 */
export function Fx() {
  const reduce = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const y1 = useTransform(scrollY, [0, 3000], [0, -340]);
  const y2 = useTransform(scrollY, [0, 3000], [0, 260]);
  const cursor = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let tx = -100, ty = -100, rx = tx, ry = ty, raf = 0;
    let magnet: HTMLElement | null = null;
    const fine = matchMedia("(pointer: fine)").matches;

    const loop = () => {
      rx += (tx - rx) * 0.17;
      ry += (ty - ry) * 0.17;
      if (cursor.current) cursor.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const lit = target?.closest<HTMLElement>(".surface, .cell");
      if (lit) {
        const r = lit.getBoundingClientRect();
        lit.style.setProperty("--mx", `${e.clientX - r.left}px`);
        lit.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
      if (!fine || reduce) return;
      tx = e.clientX;
      ty = e.clientY;
      cursor.current?.classList.add("on");
      if (dot.current) dot.current.style.transform = `translate3d(${e.clientX - rx}px, ${e.clientY - ry}px, 0)`;
      ring.current?.classList.toggle("hot", !!target?.closest("a, button, [role=checkbox], input, select, summary, label"));
      const m = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (magnet && magnet !== m) magnet.style.transform = "";
      if (m) {
        const r = m.getBoundingClientRect();
        m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.16}px, ${(e.clientY - r.top - r.height / 2) * 0.26}px)`;
      }
      magnet = m;
    };
    const onLeave = () => {
      cursor.current?.classList.remove("on");
      if (magnet) magnet.style.transform = "";
      magnet = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    if (fine && !reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce]);

  return (
    <>
      <div className="fx-bg" aria-hidden>
        <motion.div className="fx-blob fx-a" style={reduce ? undefined : { y: y1 }} />
        <motion.div className="fx-blob fx-b" style={reduce ? undefined : { y: y2 }} />
        <div className="fx-blob fx-c" />
        <div className="fx-grid" />
        <div className="fx-grain" />
      </div>
      <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[100] h-0.5 origin-left bg-accent shadow-[0_0_14px_var(--accent)]" style={{ scaleX: progress }} />
      <div ref={cursor} className="cursor" aria-hidden>
        <div ref={ring} className="cursor-ring" />
        <div ref={dot} className="cursor-dot absolute left-1/2 top-1/2 -ml-[2.5px] -mt-[2.5px]" />
      </div>
    </>
  );
}
