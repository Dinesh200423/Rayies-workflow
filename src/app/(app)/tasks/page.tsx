"use client";
import * as React from "react";
import { CalendarDays, Columns3, List, Search } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { PageHeader } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/states";
import { Tab, TabList, TabPanel, Tabs } from "@/components/ui/tabs";
import { ReassignDialog, isLate, useTaskActions } from "@/components/tasks/TaskParts";
import { TaskBoard, TaskCalendar, TaskTable } from "@/components/tasks/TaskViews";
import { departmentRole } from "@/workflow/config";
import { cn } from "@/lib/cn";

type Scope = "mine" | "team" | "all";
type View = "list" | "board" | "calendar";
const VIEWS = [["list", "List", List], ["board", "Board", Columns3], ["calendar", "Calendar", CalendarDays]] as const;
const STATUS = [["all", "Any status"], ["open", "Not finished"], ["Not Started", "Not started"], ["Assigned", "Assigned"], ["In Progress", "In progress"], ["Waiting for Approval", "Waiting for approval"], ["Revision Required", "Sent back"], ["Completed", "Completed"]] as const;

export default function TasksPage() {
  const user = useCurrentUser();
  const tasks = useStore((s) => s.tasks);
  const orders = useStore((s) => s.orders);
  const [scope, setScope] = React.useState<Scope>("mine");
  const [view, setView] = React.useState<View>("list");
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState<string>("open");
  const [lateOnly, setLateOnly] = React.useState(false);
  const a = useTaskActions();

  const visible = React.useMemo(() => {
    const hidden = new Set(user.role === "product_execution" ? orders.filter((o) => !o.peAvailable).map((o) => o.id) : []);
    return tasks.filter((t) => !hidden.has(t.orderId));
  }, [tasks, orders, user.role]);
  const inScope = React.useMemo(() => ({
    mine: visible.filter((t) => t.assigneeId === user.id),
    team: visible.filter((t) => user.role !== "super_admin" && departmentRole(t.department) === user.role),
    all: visible,
  }), [visible, user.id, user.role]);

  const shown = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    const names = new Map(orders.map((o) => [o.id, o.customerName]));
    return inScope[scope]
      .filter((t) => (status === "all" ? true : status === "open" ? t.status !== "Completed" : t.status === status))
      .filter((t) => !lateOnly || isLate(t))
      .filter((t) => !term || `${t.title} ${t.orderId} ${names.get(t.orderId) ?? ""}`.toLowerCase().includes(term))
      .sort((x, y) => Number(isLate(y)) - Number(isLate(x)) || x.dueDate.localeCompare(y.dueDate));
  }, [inScope, scope, status, lateOnly, q, orders]);

  const scopes: [Scope, string][] = [["mine", "My tasks"], ...(user.role === "super_admin" ? [] : [["team", "My team"] as [Scope, string]]), ["all", "All tasks"]];
  const open = (s: Scope) => inScope[s].filter((t) => t.status !== "Completed").length;
  const filtered = q !== "" || status !== "open" || lateOnly;

  return (
    <>
      <PageHeader title="Tasks" subtitle="Work that is waiting for you and your team. A task finishes by itself when you complete its stage on the order." />
      <Tabs value={scope} onValueChange={(v) => setScope(v as Scope)}>
        <TabList label="Whose tasks">{scopes.map(([v, l]) => <Tab key={v} value={v}>{l} ({open(v)})</Tab>)}</TabList>
        <TabPanel value={scope}>
      <div className="my-4 flex flex-wrap items-end gap-3">
        <Field label="Search" htmlFor="t-q" className="min-w-52 flex-1">
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input id="t-q" className="pl-9" placeholder="Task, order or customer" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </Field>
        <Field label="Status" htmlFor="t-status"><Select id="t-status" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <label className="touch flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="size-5" checked={lateOnly} onChange={(e) => setLateOnly(e.target.checked)} />Overdue only</label>
        <div role="group" aria-label="View" className="inline-flex rounded-md border border-line-strong p-0.5">
          {VIEWS.map(([v, l, Icon]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded px-3 text-sm font-medium md:min-h-9", view === v ? "bg-ink-800 text-white" : "text-muted hover:bg-neutral-soft")}><Icon className="size-4" aria-hidden />{l}</button>
          ))}
        </div>
      </div>
      <p className="mb-3 text-sm text-muted" aria-live="polite" data-testid="task-count">{shown.length} {shown.length === 1 ? "task" : "tasks"}{filtered ? " match your filters" : ""}</p>
      {shown.length === 0 && view !== "calendar" ? (
        <EmptyState title={filtered ? "No tasks match these filters" : scope === "mine" ? "You have no tasks right now" : "No tasks here"} body={filtered ? "Clear the search or the filters to see more." : scope === "mine" ? "When another team hands an order to you, the task shows up here. You can also look at My team or All tasks." : "New tasks appear as orders move between teams."} />
      ) : view === "list" ? <TaskTable tasks={shown} a={a} /> : view === "board" ? <TaskBoard tasks={shown} a={a} /> : <TaskCalendar tasks={shown} a={a} />}
        </TabPanel>
      </Tabs>
      <ReassignDialog a={a} />
    </>
  );
}
