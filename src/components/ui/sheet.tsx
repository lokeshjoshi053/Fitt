"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Sheet({
  open, onOpenChange, title, children, wide,
}: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className={`surface glass fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-[28px] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:inset-auto md:left-1/2 md:top-1/2 md:w-full ${wide ? "md:max-w-xl" : "md:max-w-md"} md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[28px]`}
          style={{ background: "var(--card)" }}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-fg/15 md:hidden" aria-hidden />
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold tracking-tight">{title}</Dialog.Title>
            <Dialog.Close className="grid size-11 place-items-center rounded-2xl hover:bg-fg/[0.06]" aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
