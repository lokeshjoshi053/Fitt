"use client";

import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/page-header";
import { useAction } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, Empty } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { TYPE_META } from "@/lib/colors";
import { cn } from "@/lib/cn";
import { formatTime } from "@/lib/dates";
import { ITEM_TYPES, type ItemType } from "@/lib/types";
import { removeRoutineItem, reorderRoutine, saveRoutineItem } from "@/server/actions";

type Item = { id: number; label: string; time: string; type: ItemType; supplementId: number | null; optional: boolean };

export function RoutineEditor({ items, supplements }: { items: Item[]; supplements: { id: number; name: string }[] }) {
  const [list, setList] = useState(items);
  const latest = useRef(list);
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const { pending, run } = useAction();
  useEffect(() => { setList(items); latest.current = items; }, [items]);

  const update = (next: Item[]) => { setList(next); latest.current = next; };
  const persist = () => {
    const ids = latest.current.map((i) => i.id);
    if (ids.join() !== items.map((i) => i.id).join()) run(() => reorderRoutine(ids));
  };
  const move = (index: number, by: number) => {
    const next = [...list];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    update(next);
    persist();
  };

  return (
    <div className="space-y-3">
      <PageHeader title="Routine" sub="Drag to reorder" right={<Button onClick={() => setEditing("new")}><Plus /> Add</Button>} />
      {list.length === 0 && <Card><Empty text="No items yet." action={<Button onClick={() => setEditing("new")}>Add your first item</Button>} /></Card>}
      <Reorder.Group axis="y" values={list} onReorder={update} className="space-y-2">
        {list.map((item, index) => (
          <EditorRow key={item.id} item={item} onDrop={persist} onEdit={() => setEditing(item)}
            onUp={index > 0 ? () => move(index, -1) : undefined}
            onDown={index < list.length - 1 ? () => move(index, 1) : undefined}
            onDelete={() => {
              if (!confirm(`Remove "${item.label}" from the routine? Past days keep it.`)) return;
              const before = latest.current;
              update(before.filter((i) => i.id !== item.id));
              run(async () => {
                const res = await removeRoutineItem(item.id);
                if (!res.ok) update(before);
                return res;
              });
            }} />
        ))}
      </Reorder.Group>

      <Sheet open={editing !== null} onOpenChange={() => setEditing(null)} title={editing === "new" ? "Add routine item" : "Edit routine item"}>
        {editing !== null && (
          <form
            key={editing === "new" ? "new" : editing.id}
            className="space-y-3"
            onSubmit={(e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(
                () => saveRoutineItem({
                  id: editing === "new" ? null : editing.id,
                  label: String(f.get("label")),
                  time: String(f.get("time")),
                  type: f.get("type") as ItemType,
                  supplementId: f.get("supplement") ? Number(f.get("supplement")) : null,
                  optional: f.get("optional") === "on",
                }),
                () => setEditing(null),
              );
            }}
          >
            <Field label="Name"><Input name="label" required maxLength={160} defaultValue={editing === "new" ? "" : editing.label} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Time"><Input name="time" type="time" required defaultValue={editing === "new" ? "12:00" : editing.time} /></Field>
              <Field label="Type">
                <Select name="type" defaultValue={editing === "new" ? "habit" : editing.type}>
                  {ITEM_TYPES.map((t) => <option key={t} value={t}>{TYPE_META[t].label}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Linked supplement (for caffeine and adherence)">
              <Select name="supplement" defaultValue={editing === "new" ? "" : editing.supplementId ?? ""}>
                <option value="">None</option>
                {supplements.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" name="optional" className="size-5 accent-[var(--accent)]" defaultChecked={editing !== "new" && editing.optional} />
              Optional (doesn&apos;t count toward the day)
            </label>
            <Button type="submit" className="w-full" disabled={pending}>Save</Button>
          </form>
        )}
      </Sheet>
    </div>
  );
}

function EditorRow({ item, onDrop, onEdit, onDelete, onUp, onDown }: {
  item: Item; onDrop: () => void; onEdit: () => void; onDelete: () => void; onUp?: () => void; onDown?: () => void;
}) {
  const controls = useDragControls();
  const { icon: Icon, text } = TYPE_META[item.type];
  const small = "grid h-11 w-9 place-items-center text-muted disabled:opacity-30";
  return (
    <Reorder.Item value={item} dragListener={false} dragControls={controls} onDragEnd={onDrop}
      className="flex items-center gap-1 rounded-2xl border border-border bg-card p-1">
      <span onPointerDown={(e) => controls.start(e)} className="grid size-11 cursor-grab touch-none place-items-center text-muted" aria-hidden>
        <GripVertical className="size-4" />
      </span>
      <Icon className={cn("size-4 shrink-0", text)} aria-hidden />
      <p className="min-w-0 flex-1 text-sm">
        {item.label}
        <span className="num block text-xs text-muted">{formatTime(item.time)}{item.optional ? " · optional" : ""}</span>
      </p>
      <span className="flex flex-col sm:flex-row">
        <button type="button" className={cn(small, "h-6 sm:h-11")} onClick={onUp} disabled={!onUp} aria-label={`Move ${item.label} up`}><ArrowUp className="size-4" /></button>
        <button type="button" className={cn(small, "h-6 sm:h-11")} onClick={onDown} disabled={!onDown} aria-label={`Move ${item.label} down`}><ArrowDown className="size-4" /></button>
      </span>
      <button type="button" className={small} onClick={onEdit} aria-label={`Edit ${item.label}`}><Pencil className="size-4" /></button>
      <button type="button" className={small} onClick={onDelete} aria-label={`Remove ${item.label}`}><Trash2 className="size-4" /></button>
    </Reorder.Item>
  );
}
