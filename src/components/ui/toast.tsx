"use client";
import { create } from "zustand";
import { CheckCircle2, XCircle } from "lucide-react";

interface Toast { id: number; kind: "success" | "error"; text: string }
interface ToastState { toasts: Toast[]; push: (kind: Toast["kind"], text: string) => void; dismiss: (id: number) => void }
let n = 0;
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (kind, text) => {
    const id = ++n;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, kind, text }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 6000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
export const toast = {
  success: (t: string) => useToasts.getState().push("success", t),
  error: (t: string) => useToasts.getState().push("error", t),
};

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-center gap-2 sm:items-end" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-surface p-3 shadow-lg ${t.kind === "success" ? "border-ok" : "border-bad"}`}>
          {t.kind === "success" ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden /> : <XCircle className="mt-0.5 size-5 shrink-0 text-bad" aria-hidden />}
          <p className="flex-1 text-sm">{t.text}</p>
          <button className="touch -m-2 text-sm font-medium text-signal underline" onClick={() => dismiss(t.id)}>Dismiss</button>
        </div>
      ))}
    </div>
  );
}
