import { AlertTriangle, CheckCircle2, Circle, CircleDot, Clock, RotateCcw, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "info" | "ok" | "warn" | "bad" | "sun";
const T: Record<Tone, string> = {
  neutral: "bg-neutral-soft text-text",
  info: "bg-signal-soft text-signal-dark",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  sun: "bg-sun-soft text-sun-ink",
};
const ICON: Record<Tone, React.ComponentType<{ className?: string }>> = {
  neutral: Circle, info: CircleDot, ok: CheckCircle2, warn: Clock, bad: XCircle, sun: AlertTriangle,
};

/** Status is always colour plus an icon shape plus text. */
export function Badge({ tone = "neutral", children, className, icon }: { tone?: Tone; children: React.ReactNode; className?: string; icon?: "revision" }) {
  const Icon = icon === "revision" ? RotateCcw : ICON[tone];
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", T[tone], className)}>
      <Icon className="size-3" aria-hidden />
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  Active: "info", Closed: "ok", Cancelled: "neutral", "On Hold": "warn", Rejected: "bad", "Revision Required": "warn",
  "Not Started": "neutral", Assigned: "info", "In Progress": "info", "Waiting for Approval": "warn", Completed: "ok", Overdue: "bad",
  Low: "neutral", Medium: "info", High: "warn", Urgent: "bad",
  Verified: "ok", Uploaded: "info", Required: "neutral", Approved: "ok", Submitted: "info", Draft: "neutral", "Revision Requested": "warn",
  Delivered: "ok", "In transit": "info", "PO issued": "info", "Purchase request raised": "warn", "Not started": "neutral",
  "In progress": "info", Scheduled: "info", Passed: "ok", "Rework required": "bad", "Grid synced": "ok", "Meter installed": "info", Applied: "info",
  "Not applied": "neutral", Drafted: "neutral", "Query raised": "warn", "Under review": "warn", "Internally approved": "ok", Received: "ok", "Disbursement awaited": "info",
  Yes: "ok", No: "neutral", Feasible: "ok", "Feasible with changes": "warn", "Not feasible": "bad", Pending: "neutral",
};
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_TONE[status] ?? "neutral";
  return <Badge tone={tone} className={className} icon={status.includes("Revision") ? "revision" : undefined}>{status}</Badge>;
}
