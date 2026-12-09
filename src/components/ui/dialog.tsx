"use client";
import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "./button";
import { Textarea } from "./field";
import { cn } from "@/lib/cn";

export function Modal({
  open, onOpenChange, title, description, children, className,
}: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: React.ReactNode; className?: string }) {
  // Dialogs here are opened from state, not a Radix trigger, so remember who had focus and give it back on close.
  const opener = React.useRef<HTMLElement | null>(null);
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink-950/50" />
        <D.Content
          onOpenAutoFocus={() => { opener.current = document.activeElement as HTMLElement | null; }}
          onCloseAutoFocus={(e) => { if (opener.current?.isConnected) { e.preventDefault(); opener.current.focus(); } }}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-surface p-6 shadow-xl",
            className,
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <D.Title className="font-display text-lg font-semibold">{title}</D.Title>
              {description ? <D.Description className="mt-1 text-sm text-muted">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
            </div>
            <D.Close className="touch -mr-2 -mt-2 inline-flex items-center justify-center rounded-md text-muted hover:bg-neutral-soft" aria-label="Close dialog">
              <X className="size-5" aria-hidden />
            </D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export interface ConfirmProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  danger?: boolean;
  /** Ask for text. Required text blocks the confirm button. */
  inputLabel?: string;
  inputRequired?: boolean;
  inputPlaceholder?: string;
  error?: string | null;
  onConfirm: (text: string) => void;
  children?: React.ReactNode;
}
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, danger, inputLabel, inputRequired, inputPlaceholder, error, onConfirm, children }: ConfirmProps) {
  const [text, setText] = React.useState("");
  React.useEffect(() => { if (open) setText(""); }, [open]);
  const blocked = !!inputRequired && text.trim().length < 3;
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <form
        onSubmit={(e) => { e.preventDefault(); if (!blocked) onConfirm(text.trim()); }}
        className="flex flex-col gap-4"
      >
        {children}
        {inputLabel && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-text" className="text-sm font-medium">{inputLabel}{inputRequired ? " (required)" : ""}</label>
            <Textarea id="confirm-text" value={text} onChange={(e) => setText(e.target.value)} placeholder={inputPlaceholder} aria-invalid={!!error} />
            {inputRequired && blocked && <p className="text-xs text-muted">Add at least a few words. The button turns on when you do.</p>}
          </div>
        )}
        {error && <p role="alert" className="rounded-md bg-bad-soft p-3 text-sm font-medium text-bad">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant={danger ? "danger" : "primary"} disabled={blocked}>{confirmLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
