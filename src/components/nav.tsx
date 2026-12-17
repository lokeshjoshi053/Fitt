"use client";

import { CalendarCheck, ChartColumn, Scale, Settings, Utensils } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/", label: "Today", icon: CalendarCheck },
  { href: "/food", label: "Food", icon: Utensils },
  { href: "/weight", label: "Weight", icon: Scale },
  { href: "/progress", label: "Progress", icon: ChartColumn },
  { href: "/settings", label: "Settings", icon: Settings },
];

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <rect width="32" height="32" rx="10" fill="var(--fg)" />
      <g fill="none" strokeLinecap="round" strokeWidth="3" transform="rotate(-90 16 16)">
        <circle cx="16" cy="16" r="9.5" stroke="var(--bg)" strokeDasharray="44 60" />
        <circle cx="16" cy="16" r="4.5" stroke="var(--accent)" strokeDasharray="20 29" />
      </g>
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="glass fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-y-0 border-l-0 p-4 md:flex">
        <div className="flex items-center gap-3 px-2 py-4">
          <Logo />
          <span className="text-lg font-semibold tracking-tight">FitTrack</span>
        </div>
        <nav aria-label="Main" className="mt-4">
          <ul className="space-y-1">
            {TABS.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={cn("relative flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm transition-colors", isActive(href) ? "font-semibold text-fg" : "text-muted hover:text-fg")}
                >
                  {isActive(href) && (
                    <motion.span layoutId="side-pill" className="absolute inset-0 rounded-2xl bg-fg/[0.07]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
                  )}
                  {isActive(href) && <motion.span layoutId="side-bar" className="absolute -left-4 h-5 w-1 rounded-r-full bg-accent" />}
                  <Icon className="relative size-[18px]" aria-hidden />
                  <span className="relative">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="eyebrow mt-auto px-2">Day runs 10 AM to 10 AM IST</p>
      </aside>

      {/* Mobile floating dock */}
      <nav
        aria-label="Main"
        className="glass fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 rounded-[28px] p-1.5 shadow-[0_20px_40px_-12px_rgb(0_0_0/0.4)] md:hidden"
      >
        <ul className="flex">
          {TABS.map(({ href, label, icon: Icon }) => (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] text-[11px] transition-colors", isActive(href) ? "font-semibold text-fg" : "text-muted")}
              >
                {isActive(href) && (
                  <motion.span layoutId="dock-pill" className="absolute inset-0 rounded-[22px] bg-fg/[0.09]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                )}
                <Icon className={cn("relative size-5 transition-transform", isActive(href) && "scale-110 text-accent")} aria-hidden />
                <span className="relative">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
