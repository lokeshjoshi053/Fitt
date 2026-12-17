"use client";

import { setCheck, setCustomCheck } from "@/server/actions";

export type TickOp = { kind: "item" | "custom"; date: string; id: number; checked: boolean; at: string };
const KEY = "fittrack.queue";

export const opKey = (o: Pick<TickOp, "kind" | "date" | "id">) => `${o.kind}:${o.date}:${o.id}`;

export function readQueue(): TickOp[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as TickOp[];
  } catch {
    return [];
  }
}
const write = (q: TickOp[]) => localStorage.setItem(KEY, JSON.stringify(q));

/** Latest op per item wins. */
export function enqueue(op: TickOp) {
  write([...readQueue().filter((o) => opKey(o) !== opKey(op)), op]);
}

let chain: Promise<void> = Promise.resolve();

/** Sends queued ticks in order. Stops at the first network failure and keeps the rest. */
export function flush(onError: (message: string) => void): Promise<void> {
  chain = chain.then(async () => {
    for (let op = readQueue()[0]; op; op = readQueue()[0]) {
      try {
        const res =
          op.kind === "item"
            ? await setCheck({ date: op.date, itemId: op.id, checked: op.checked, at: op.at })
            : await setCustomCheck({ id: op.id, checked: op.checked, at: op.at });
        if (!res.ok) onError(res.error);
      } catch {
        return;
      }
      const sent = JSON.stringify(op);
      write(readQueue().filter((o) => JSON.stringify(o) !== sent));
    }
  });
  return chain;
}
