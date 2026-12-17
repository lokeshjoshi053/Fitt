import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AnimatedNumber } from "./animated-number";

export function Card({ className, interactive, ...props }: ComponentProps<"section"> & { interactive?: boolean }) {
  return <section className={cn("surface rounded-[22px] p-5", interactive && "hover-lift", className)} {...props} />;
}

export function CardTitle({ children, action, eyebrow }: { children: ReactNode; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-2">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="text-[15px] font-semibold tracking-tight">{children}</h2>
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <Card interactive className="p-4">
      <p className="eyebrow">{label}</p>
      <p className="display num mt-3 text-[1.75rem]">{typeof value === "number" ? <AnimatedNumber value={value} /> : value}</p>
      {sub != null && <p className="mt-2 text-xs text-muted">{sub}</p>}
    </Card>
  );
}

export function Empty({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="max-w-xs text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}
