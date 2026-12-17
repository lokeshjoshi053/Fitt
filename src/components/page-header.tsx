import type { ReactNode } from "react";

export function PageHeader({ title, sub, right, eyebrow }: { title: string; sub?: ReactNode; right?: ReactNode; eyebrow?: string }) {
  return (
    <header className="glass sticky top-0 z-20 -mx-4 mb-6 flex min-h-[4.5rem] items-center justify-between gap-3 border-x-0 border-t-0 px-4 py-3 md:-mx-8 md:px-8">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-0.5">{eyebrow}</p>}
        <h1 className="truncate text-[1.65rem] font-semibold leading-tight tracking-[-0.035em]">{title}</h1>
        {sub && <p className="line-clamp-2 text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </header>
  );
}
