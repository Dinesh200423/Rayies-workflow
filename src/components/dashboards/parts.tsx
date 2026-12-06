"use client";
import Link from "next/link";
import { useStore } from "@/store/useStore";
import type { Order, Task } from "@/lib/types";
import { Panel, Stat } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { Timeline } from "@/components/orders/Timeline";
import { fmtDate } from "@/lib/format";
import { stageOf } from "@/workflow/config";
import { userName } from "@/lib/selectors";

export const KpiRow = ({ children }: { children: React.ReactNode }) => <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
export { Stat };

export function OrderMiniList({ title, orders, empty, href }: { title: string; orders: Order[]; empty: string; href?: string }) {
  const users = useStore((s) => s.users);
  return (
    <Panel title={title} action={href ? <Link href={href} className="touch inline-flex items-center text-sm font-medium text-signal underline">View all</Link> : undefined} bodyClass="p-0">
      {orders.length === 0 ? <p className="p-5 text-sm text-muted">{empty}</p> : (
        <ul className="divide-y divide-line">
          {orders.slice(0, 6).map((o) => (
            <li key={o.id}>
              <Link href={`/orders/detail?id=${o.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-2.5 hover:bg-paper">
                <span className="min-w-0"><span className="block text-sm font-medium">{o.id} · {o.customerName}</span><span className="block text-xs text-muted">{o.stage}. {stageOf(o.stage).name} · {userName(users, o.assigneeId)}</span></span>
                <StatusBadge status={o.status === "Active" ? o.priority : o.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function TaskMiniList({ title, tasks, empty }: { title: string; tasks: Task[]; empty: string }) {
  return (
    <Panel title={title} action={<Link href="/tasks" className="touch inline-flex items-center text-sm font-medium text-signal underline">All tasks</Link>} bodyClass="p-0">
      {tasks.length === 0 ? <p className="p-5 text-sm text-muted">{empty}</p> : (
        <ul className="divide-y divide-line">
          {tasks.slice(0, 6).map((t) => (
            <li key={t.id} className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-5 py-2.5">
              <span className="min-w-0"><Link className="block text-sm font-medium hover:underline" href={`/orders/detail?id=${t.orderId}`}>{t.title}</Link><span className="block text-xs text-muted">{t.orderId} · due {fmtDate(t.dueDate)}</span></span>
              <StatusBadge status={t.status} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function ActivityPanel({ filter, title = "Recent activity" }: { filter?: (orderId: string | null) => boolean; title?: string }) {
  const activity = useStore((s) => s.activity);
  const entries = (filter ? activity.filter((a) => filter(a.orderId)) : activity).filter((a) => a.kind !== "task").slice(0, 6);
  return <Panel title={title}>{entries.length ? <Timeline entries={entries} showOrder /> : <EmptyState title="No activity yet" />}</Panel>;
}
