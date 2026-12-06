"use client";
import * as React from "react";
import { create } from "zustand";
import type { ChecklistItem, Order } from "@/lib/types";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { canEditRecord, type RecordKey } from "@/lib/permissions";
import { isFinished } from "@/lib/selectors";
import { stageOf } from "@/workflow/config";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/** Forms report unsaved edits here so stage actions can refuse to run over them. */
export const useDirty = create<{ dirty: boolean; set: (d: boolean) => void }>((set) => ({ dirty: false, set: (dirty) => set({ dirty }) }));
export function useReportDirty(dirty: boolean) {
  const set = useDirty((s) => s.set);
  React.useEffect(() => { set(dirty); return () => set(false); }, [dirty, set]);
}

/** A record is editable by its owning role, only while the order is at the stage that works on it. */
export function useEditable(order: Order, key: RecordKey, stages: number[]) {
  const role = useCurrentUser().role;
  const allowedRole = canEditRecord(role, key);
  const atStage = stages.includes(order.stage) && !isFinished(order);
  let reason = "";
  if (!allowedRole) reason = "Only the owning department can change this record. You can read it.";
  else if (!atStage) reason = order.stage < Math.min(...stages)
    ? `This record opens when the order reaches ${stageOf(Math.min(...stages)).name}.`
    : "This stage is complete, so the record is read-only. A reviewer can send the order back to reopen it.";
  return { editable: allowedRole && atStage, reason };
}

export function ReadOnlyNote({ reason }: { reason: string }) {
  if (!reason) return null;
  return <p data-testid="readonly-note" className="mb-4 rounded-md bg-neutral-soft px-3 py-2 text-sm">{reason}</p>;
}

export function ChecklistEditor({ items, onChange, disabled, label }: { items: ChecklistItem[]; onChange: (next: ChecklistItem[]) => void; disabled?: boolean; label: string }) {
  const done = items.filter((i) => i.done).length;
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{label} <span className="tnum font-normal text-muted">({done} of {items.length} done)</span></legend>
      <ul className="flex flex-col">
        {items.map((i) => (
          <li key={i.id}>
            <label className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-1 text-sm hover:bg-paper ${disabled ? "cursor-not-allowed opacity-70" : ""}`}>
              <input type="checkbox" className="size-5 accent-[#1F5FBF]" checked={i.done} disabled={disabled} onChange={(e) => onChange(items.map((x) => (x.id === i.id ? { ...x, done: e.target.checked } : x)))} />
              <span>{i.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

export function FilePicker({ label, names, onAdd, onRemove, multiple, disabled, accept, id }: {
  label: string; names: string[]; onAdd: (names: string[]) => void; onRemove?: (name: string) => void; multiple?: boolean; disabled?: boolean; accept?: string; id: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input
        id={id} type="file" multiple={multiple} accept={accept} disabled={disabled}
        onChange={(e) => { const n = Array.from(e.target.files ?? []).map((f) => f.name); if (n.length) onAdd(n); e.target.value = ""; }}
        className="min-h-11 rounded-md border border-line-strong bg-surface text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:border-0 file:bg-neutral-soft file:px-4 file:text-sm file:font-medium disabled:opacity-60"
      />
      <p className="text-xs text-muted">Prototype: only the file name is kept. Nothing is uploaded anywhere.</p>
      {names.length > 0 && (
        <ul className="flex flex-wrap gap-2" data-testid={`${id}-names`}>
          {names.map((n) => (
            <li key={n} className="inline-flex items-center gap-2 rounded-full bg-signal-soft px-3 py-1 text-xs font-medium text-signal-dark">
              {n}
              {onRemove && !disabled && <button className="font-bold" aria-label={`Remove ${n}`} onClick={() => onRemove(n)}>×</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Save the order record through the store, with a toast. */
export function useSaveRecord(order: Order, key: RecordKey) {
  const updateRecord = useStore((s) => s.updateRecord);
  return React.useCallback((patch: (o: Order) => Order, text: string) => {
    const r = updateRecord(order.id, key, patch, text);
    if (!r.ok) toast.error(r.error); else toast.success(text);
    return r.ok;
  }, [updateRecord, order.id, key]);
}

export function SaveBar({ onSave, disabled, label = "Save changes", dirty }: { onSave: () => void; disabled?: boolean; label?: string; dirty?: boolean }) {
  return (
    <div className="mt-5 flex items-center justify-end gap-3">
      {dirty && <span className="text-sm text-muted" role="status">Unsaved changes</span>}
      <Button onClick={onSave} disabled={disabled}>{label}</Button>
    </div>
  );
}
