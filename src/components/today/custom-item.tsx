"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { TYPE_META } from "@/lib/colors";
import { ITEM_TYPES } from "@/lib/types";
import { addCustomItem } from "@/server/actions";

export function AddCustomItem({ supplements }: { supplements: { id: number; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("habit");
  const [suppId, setSuppId] = useState("");
  const [label, setLabel] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <Button variant="outline" className="flex-1" onClick={() => setOpen(true)}>
        <Plus /> Add item for today
      </Button>
      <Sheet open={open} onOpenChange={setOpen} title="Add an item for today">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => addCustomItem({ label, type, supplementId: type === "supplement" && suppId ? Number(suppId) : null }),
              () => { setOpen(false); setLabel(""); setSuppId(""); },
            );
          }}
        >
          <Field label="Type">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {ITEM_TYPES.map((t) => <option key={t} value={t}>{TYPE_META[t].label}</option>)}
            </Select>
          </Field>
          {type === "supplement" && (
            <Field label="Supplement (counts its caffeine)">
              <Select
                value={suppId}
                onChange={(e) => {
                  setSuppId(e.target.value);
                  setLabel(supplements.find((s) => String(s.id) === e.target.value)?.name ?? "");
                }}
              >
                <option value="">Other</option>
                {supplements.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
          )}
          <Field label="Name">
            <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} required />
          </Field>
          <Button type="submit" className="w-full" disabled={pending}>Add</Button>
        </form>
      </Sheet>
    </>
  );
}
