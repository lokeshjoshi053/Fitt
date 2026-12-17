import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "min-h-11 w-full rounded-2xl border border-border bg-card-2/60 px-3.5 text-base text-fg transition-colors placeholder:text-muted hover:border-fg/25 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, className)} {...props} />;
}
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="eyebrow block">{label}</span>
      {children}
    </label>
  );
}
