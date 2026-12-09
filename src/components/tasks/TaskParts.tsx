"use client";
import * as React from "react";
import Link from "next/link";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import type { Task } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { departmentRole } from "@/workflow/config";
import { isOverdue } from "@/config/mockClock";
import { fmtDate } from "@/lib/format";
import { userName } from "@/lib/selectors";

export const isLate = (t: Task) => t.status !== "Completed" && (t.status === "Overdue" || isOverdue(t.dueDate));
const STARTABLE: Task["status"][] = ["Not Started", "Assigned", "Overdue", "Revision Required"];

export function useTaskActions() {
  const user = useCurrentUser();
  const updateTaskStatus = useStore((s) => s.updateTaskStatus);
  const [reassigning, setReassigning] = React.useState<Task | null>(null);
  const canAct = (t: Task) => user.role === "super_admin" || departmentRole(t.department) === user.role;
  const start = (t: Task) => {
    const r = updateTaskStatus(t.id, "In Progress");
    if (r.ok) toast.success(`Started: ${t.title}`); else toast.error(r.error);
  };
  return { canAct, start, reassigning, setReassigning };
}

/** The status, plus a red "Overdue" tag when the due date has passed but the status says something else. */
export function TaskStatus({ t }: { t: Task }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <StatusBadge status={t.status} />
      {isLate(t) && t.status !== "Overdue" && <Badge tone="bad">Overdue</Badge>}
    </span>
  );
}

export function TaskButtons({ t, a }: { t: Task; a: ReturnType<typeof useTaskActions> }) {
  const can = a.canAct(t);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Link href={`/orders/detail?id=${t.orderId}`} className="touch inline-flex items-center text-sm font-medium text-signal underline" aria-label={`Open order ${t.orderId} for ${t.title}`}>Open order</Link>
      {can && STARTABLE.includes(t.status) && <Button size="sm" variant="secondary" onClick={() => a.start(t)} aria-label={`Start ${t.title}`}>Start</Button>}
      {can && t.status !== "Completed" && <Button size="sm" variant="ghost" onClick={() => a.setReassigning(t)} aria-label={`Reassign ${t.title}`}>Reassign</Button>}
    </span>
  );
}

export function ReassignDialog({ a }: { a: ReturnType<typeof useTaskActions> }) {
  const users = useStore((s) => s.users);
  const reassignTask = useStore((s) => s.reassignTask);
  const task = a.reassigning;
  const people = React.useMemo(() => (task ? users.filter((u) => u.active && u.department === task.department) : []), [users, task]);
  const [to, setTo] = React.useState("");
  React.useEffect(() => { setTo(task?.assigneeId ?? people[0]?.id ?? ""); }, [task, people]);
  return (
    <Modal open={!!task} onOpenChange={(o) => !o && a.setReassigning(null)} title="Reassign this task" description={task ? `${task.title}. Only people in ${task.department} are listed.` : undefined}>
      <div className="flex flex-col gap-4">
        <Field label="Give it to" htmlFor="reassign-to"><Select id="reassign-to" value={to} onChange={(e) => setTo(e.target.value)}>{people.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.title})</option>)}</Select></Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => a.setReassigning(null)}>Cancel</Button>
          <Button disabled={!to || to === task?.assigneeId} onClick={() => {
            if (!task) return;
            const r = reassignTask(task.id, to);
            if (r.ok) { toast.success(`Reassigned to ${userName(users, to)}`); a.setReassigning(null); } else toast.error(r.error);
          }}>Reassign</Button>
        </div>
        {to === task?.assigneeId && <p className="text-xs text-muted">This task is already with that person. Pick someone else.</p>}
      </div>
    </Modal>
  );
}

export function TaskCard({ t, a }: { t: Task; a: ReturnType<typeof useTaskActions> }) {
  const users = useStore((s) => s.users);
  return (
    <li className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3" data-testid="task-card">
      <p className="text-sm font-medium leading-snug">{t.title}</p>
      <p className="text-xs text-muted">{t.orderId} · {userName(users, t.assigneeId)} · due {fmtDate(t.dueDate)}</p>
      <TaskStatus t={t} />
      <TaskButtons t={t} a={a} />
    </li>
  );
}
