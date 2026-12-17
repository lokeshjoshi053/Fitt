"use client";

import { useEffect, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/types";

export const toast = (message: string) => window.dispatchEvent(new CustomEvent("toast", { detail: message }));

export function Toaster() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(null), 4000);
    };
    window.addEventListener("toast", show);
    return () => window.removeEventListener("toast", show);
  }, []);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4">
      {message && <p className="rounded-xl bg-fg px-4 py-2 text-sm text-bg shadow-lg">{message}</p>}
    </div>
  );
}

/** Runs a server action with a pending flag and a toast on failure. */
export function useAction() {
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ActionResult>, onDone?: () => void, doneMessage?: string) =>
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          toast(result.error);
          return;
        }
        if (doneMessage) toast(doneMessage);
        onDone?.();
      } catch {
        toast(navigator.onLine ? "Something went wrong. Try again." : "You're offline. That wasn't saved.");
      }
    });
  return { pending, run };
}
