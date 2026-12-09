"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Bell, CheckCheck, ClipboardCheck, Clock, Info, RotateCcw } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import type { NotificationItem } from "@/lib/types";
import { PageHeader } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { fmtDateTime, relDays } from "@/lib/format";
import { cn } from "@/lib/cn";
import { toast } from "@/components/ui/toast";

const KIND: Record<NotificationItem["kind"], { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  assignment: { label: "New work", icon: Bell }, approval: { label: "Needs a decision", icon: ClipboardCheck }, revision: { label: "Sent back", icon: RotateCcw },
  reminder: { label: "Reminder", icon: Clock }, overdue: { label: "Overdue", icon: AlertTriangle }, info: { label: "For your information", icon: Info },
};
const SIZE = 10;

export default function NotificationsPage() {
  const user = useCurrentUser();
  const all = useStore((s) => s.notifications);
  const markRead = useStore((s) => s.markRead);
  const markAllRead = useStore((s) => s.markAllRead);
  const [only, setOnly] = React.useState<"all" | "unread">("all");
  const [kind, setKind] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);

  const mine = React.useMemo(() => all.filter((n) => n.toRole === user.role).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [all, user.role]);
  const unread = mine.filter((n) => !n.read).length;
  const shown = React.useMemo(() => mine.filter((n) => (only === "all" || !n.read) && (kind === "all" || n.kind === kind)), [mine, only, kind]);
  React.useEffect(() => setPage(1), [only, kind, user.role]);
  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const rows = shown.slice((page - 1) * SIZE, page * SIZE);

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Updates for your role. Opening one takes you to the order. Reminders and overdue alerts here are samples, and nothing is sent by email or SMS."
        actions={<Button variant="secondary" disabled={unread === 0} onClick={() => { markAllRead(user.role); toast.success("All notifications are marked as read."); }}><CheckCheck className="size-4" aria-hidden />Mark all as read</Button>}
      />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div role="group" aria-label="Show" className="inline-flex rounded-md border border-line-strong p-0.5">
          {([["all", `All (${mine.length})`], ["unread", `Unread (${unread})`]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={only === v} onClick={() => setOnly(v)} className={cn("min-h-11 rounded px-3 text-sm font-medium md:min-h-9", only === v ? "bg-ink-800 text-white" : "text-muted hover:bg-neutral-soft")}>{l}</button>
          ))}
        </div>
        <Field label="Type" htmlFor="n-kind"><Select id="n-kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">All types</option>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
      </div>
      {shown.length === 0 ? (
        <EmptyState title={only === "unread" ? "You have read everything" : "No notifications yet"} body={only === "unread" ? "New updates will appear here when another team hands work over." : "You will see updates here when orders move to you."} />
      ) : (
        <>
          <ul className="flex flex-col gap-2" aria-label="Notifications">
            {rows.map((n) => {
              const K = KIND[n.kind];
              const href = n.orderId ? `/orders/detail?id=${n.orderId}` : n.taskId ? "/tasks" : null;
              return (
                <li key={n.id} data-testid="notification" data-read={n.read} className={cn("flex flex-wrap items-start gap-3 rounded-lg border p-4", n.read ? "border-line bg-surface" : "border-signal/40 bg-signal-soft")}>
                  <K.icon className={cn("mt-0.5 size-5 shrink-0", n.kind === "overdue" ? "text-bad" : "text-signal-dark")} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{!n.read && <span className="mr-2 inline-block size-2 rounded-full bg-signal align-middle" aria-hidden />}{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</p>
                    <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted"><Badge tone={n.kind === "overdue" ? "bad" : "neutral"}>{K.label}</Badge>{n.sample && <Badge tone="sun">Sample, nothing was sent</Badge>}<time dateTime={n.createdAt}>{fmtDateTime(n.createdAt)} ({relDays(n.createdAt)})</time></p>
                  </div>
                  <div className="flex items-center gap-2">
                    {href && <Link href={href} onClick={() => markRead(n.id, true)} className="touch inline-flex items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium hover:bg-paper">{n.orderId ? "Open order" : "Open tasks"}</Link>}
                    <Button size="sm" variant="ghost" onClick={() => markRead(n.id, !n.read)} aria-label={`${n.read ? "Mark unread" : "Mark read"}: ${n.title}`}>{n.read ? "Mark unread" : "Mark read"}</Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} pages={pages} total={shown.length} size={SIZE} onPage={setPage} />
        </>
      )}
    </>
  );
}
