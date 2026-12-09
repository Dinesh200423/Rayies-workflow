"use client";
import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "@/store/useStore";
import type { Task } from "@/lib/types";
import { TableWrap, Td, Th } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { TaskButtons, TaskCard, TaskStatus, isLate, type useTaskActions } from "./TaskParts";
import { MOCK_TODAY } from "@/config/mockClock";
import { fmtDate } from "@/lib/format";
import { userName } from "@/lib/selectors";
import { cn } from "@/lib/cn";

type Actions = ReturnType<typeof useTaskActions>;
export const PAGE = 10;

export function TaskTable({ tasks, a }: { tasks: Task[]; a: Actions }) {
  const users = useStore((s) => s.users);
  const [page, setPage] = React.useState(1);
  React.useEffect(() => setPage(1), [tasks]);
  const pages = Math.max(1, Math.ceil(tasks.length / PAGE));
  const rows = tasks.slice((page - 1) * PAGE, page * PAGE);
  return (
    <>
      <TableWrap label="Tasks">
        <thead><tr><Th>Task</Th><Th>Order</Th><Th>Team</Th><Th>Assigned to</Th><Th>Due</Th><Th>Status</Th><Th>What you can do</Th></tr></thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} data-testid="task-row">
              <Td className="min-w-52 font-medium">{t.title}</Td>
              <Td><Link className="text-signal underline" href={`/orders/detail?id=${t.orderId}`}>{t.orderId}</Link></Td>
              <Td>{t.department}</Td>
              <Td>{userName(users, t.assigneeId)}</Td>
              <Td className={cn("whitespace-nowrap", isLate(t) && "font-semibold text-bad")}>{fmtDate(t.dueDate)}</Td>
              <Td><TaskStatus t={t} /></Td>
              <Td><TaskButtons t={t} a={a} /></Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <Pagination page={page} pages={pages} total={tasks.length} size={PAGE} onPage={setPage} />
    </>
  );
}

const COLUMNS: { title: string; hint: string; match: (t: Task) => boolean }[] = [
  { title: "To do", hint: "Not started yet", match: (t) => ["Not Started", "Assigned", "Overdue"].includes(t.status) },
  { title: "In progress", hint: "Someone is working on it", match: (t) => t.status === "In Progress" },
  { title: "Waiting or sent back", hint: "Needs a decision or a fix", match: (t) => t.status === "Waiting for Approval" || t.status === "Revision Required" },
  { title: "Done", hint: "Stage completed", match: (t) => t.status === "Completed" },
];

export function TaskBoard({ tasks, a }: { tasks: Task[]; a: Actions }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" data-testid="task-board">
      {COLUMNS.map((c) => {
        const items = tasks.filter(c.match);
        const shown = c.title === "Done" ? items.slice(0, 8) : items;
        return (
          <section key={c.title} aria-label={`${c.title}, ${items.length} tasks`} className="flex min-w-0 flex-col gap-2 rounded-lg bg-neutral-soft p-3">
            <header><h3 className="font-display text-sm font-semibold">{c.title} <span className="tnum text-muted">({items.length})</span></h3><p className="text-xs text-muted">{c.hint}</p></header>
            {shown.length === 0 ? <p className="rounded-md border border-dashed border-line-strong p-3 text-center text-xs text-muted">Nothing here</p> : <ul className="flex flex-col gap-2">{shown.map((t) => <TaskCard key={t.id} t={t} a={a} />)}</ul>}
            {items.length > shown.length && <p className="text-xs text-muted">Showing the latest {shown.length}. Use the list view to see all {items.length}.</p>}
          </section>
        );
      })}
    </div>
  );
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function TaskCalendar({ tasks, a }: { tasks: Task[]; a: Actions }) {
  const [month, setMonth] = React.useState(MOCK_TODAY.slice(0, 7));
  const [day, setDay] = React.useState<string | null>(MOCK_TODAY);
  const [y, m] = month.split("-").map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDay = React.useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) { const k = t.dueDate.slice(0, 10); map.set(k, [...(map.get(k) ?? []), t]); }
    return map;
  }, [tasks]);
  const move = (delta: number) => {
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(d.toISOString().slice(0, 7)); setDay(null);
  };
  const picked = day ? byDay.get(day) ?? [] : [];
  const cells = Array.from({ length: lead + days }, (_, i) => (i < lead ? null : i - lead + 1));
  return (
    <div data-testid="task-calendar">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft className="size-4" aria-hidden />Previous</Button>
        <h3 className="font-display text-base font-semibold" aria-live="polite">{MONTH_NAMES[m - 1]} {y}</h3>
        <Button variant="secondary" size="sm" onClick={() => move(1)} aria-label="Next month">Next<ChevronRight className="size-4" aria-hidden /></Button>
      </div>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label={`Tasks due in ${MONTH_NAMES[m - 1]} ${y}`}>
        {WEEK.map((w) => <div key={w} aria-hidden className="py-1 text-center text-xs font-semibold text-muted">{w}</div>)}
        {cells.map((n, i) => {
          if (n === null) return <div key={`b${i}`} aria-hidden />;
          const key = `${month}-${String(n).padStart(2, "0")}`;
          const list = byDay.get(key) ?? [];
          const late = list.some(isLate);
          return (
            <div key={key}>
              <button type="button" onClick={() => setDay(key)} aria-pressed={day === key}
                className={cn("flex min-h-12 w-full flex-col items-center justify-start gap-0.5 rounded-md border p-1 text-sm hover:bg-paper", day === key ? "border-signal bg-signal-soft" : "border-line bg-surface", key === MOCK_TODAY && "ring-2 ring-sun")}>
                <span className="tnum font-medium">{n}</span><span className="sr-only"> {MONTH_NAMES[m - 1]}{key === MOCK_TODAY ? ", today" : ""}.</span>
                {list.length > 0 && <span className={cn("tnum min-w-5 rounded-full px-1 text-xs font-semibold", late ? "bg-bad-soft text-bad" : "bg-signal-soft text-signal-dark")}>{list.length}<span className="sr-only"> {list.length === 1 ? "task" : "tasks"} due{late ? ", some overdue" : ""}</span></span>}
              </button>
            </div>
          );
        })}
      </div>
      <div className="mt-4" aria-live="polite">
        {!day ? <p className="text-sm text-muted">Pick a day to see the tasks due on it.</p>
          : picked.length === 0 ? <EmptyState title={`Nothing is due on ${fmtDate(day)}`} />
          : <><h4 className="mb-2 font-display text-sm font-semibold">Due on {fmtDate(day)}</h4><ul className="grid gap-2 md:grid-cols-2">{picked.map((t) => <TaskCard key={t.id} t={t} a={a} />)}</ul></>}
      </div>
    </div>
  );
}
