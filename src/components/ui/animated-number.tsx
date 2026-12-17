"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Counts from the previous value to the new one. Static under reduced motion. */
export function AnimatedNumber({ value, digits = 0, prefix = "", suffix = "" }: {
  value: number; digits?: number; prefix?: string; suffix?: string;
}) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(from.current, value, { duration: 0.9, ease: [0.2, 0.8, 0.2, 1], onUpdate: setShown });
    from.current = value;
    return () => controls.stop();
  }, [value, reduce]);
  return (
    <>
      {prefix}
      {shown.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}
      {suffix}
    </>
  );
}
