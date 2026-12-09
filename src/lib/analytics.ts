import type { Department, Order, SiteType, Task, User } from "./types";
import { DEPARTMENTS, STAGES, stageOf } from "@/workflow/config";
import { MOCK_TODAY, daysBetween } from "@/config/mockClock";
import { monthKey, monthLabel } from "./format";

/** Pure helpers behind Reports and the Super Admin dashboard. Nothing here reads the real clock. */

export const isLive = (o: Pick<Order, "status">) => o.status !== "Closed" && o.status !== "Cancelled";
/** Delayed = still open and past its target date. */
export const isDelayed = (o: Pick<Order, "status" | "targetDate">) => isLive(o) && o.targetDate.slice(0, 10) < MOCK_TODAY;
const openTask = (t: Task) => t.status !== "Completed";

export interface ReportFilter {
  /** Only orders created in the last N months (counting the current month). 0 means all time. */
  months: number;
  department: Department | "all";
  siteType: SiteType | "all";
}
export const NO_FILTER: ReportFilter = { months: 0, department: "all", siteType: "all" };

export function monthsBack(n: number, today = MOCK_TODAY): string[] {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

export function filterOrders(orders: Order[], f: ReportFilter): Order[] {
  const from = f.months > 0 ? monthsBack(f.months)[0] : null;
  return orders.filter((o) =>
    (!from || monthKey(o.createdAt) >= from) &&
    (f.siteType === "all" || o.siteType === f.siteType) &&
    (f.department === "all" || (isLive(o) && stageOf(o.stage).department === f.department)),
  );
}
/** Tasks that belong to the orders in view, so every number on a page agrees. */
export const tasksFor = (tasks: Task[], orders: Order[]) => {
  const ids = new Set(orders.map((o) => o.id));
  return tasks.filter((t) => ids.has(t.orderId));
};

export function kpis(orders: Order[], tasks: Task[]) {
  const closed = orders.filter((o) => o.status === "Closed" && o.completedAt);
  const days = closed.map((o) => daysBetween(o.createdAt, o.completedAt!));
  return {
    total: orders.length,
    active: orders.filter(isLive).length,
    completed: closed.length,
    delayed: orders.filter(isDelayed).length,
    avgDays: days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : null,
    pendingTasks: tasks.filter(openTask).length,
    overdueTasks: tasks.filter((t) => t.status === "Overdue").length,
  };
}

export const byStage = (orders: Order[]) =>
  STAGES.map((s) => ({ stage: s.id, name: s.name, short: s.short, department: s.department, count: orders.filter((o) => isLive(o) && o.stage === s.id).length }));

export function byDepartment(orders: Order[], tasks: Task[]) {
  return DEPARTMENTS.map((d) => {
    const mine = tasks.filter((t) => t.department === d);
    const done = mine.filter((t) => t.status === "Completed" && t.completedAt);
    const onTime = done.filter((t) => t.completedAt!.slice(0, 10) <= t.dueDate.slice(0, 10)).length;
    return {
      department: d,
      orders: orders.filter((o) => isLive(o) && stageOf(o.stage).department === d).length,
      open: mine.filter(openTask).length,
      overdue: mine.filter((t) => t.status === "Overdue").length,
      completed: done.length,
      onTimePct: done.length ? Math.round((onTime / done.length) * 100) : null,
    };
  });
}

export const STATUS_ORDER = ["Active", "Revision Required", "On Hold", "Rejected", "Closed", "Cancelled"] as const;
export const byStatus = (orders: Order[]) =>
  STATUS_ORDER.map((status) => ({ status, count: orders.filter((o) => o.status === status).length })).filter((r) => r.count > 0);

/** Orders created and orders completed per month, with empty months filled in. */
export function monthly(orders: Order[], span = 6, today = MOCK_TODAY) {
  const keys = monthsBack(span, today);
  return keys.map((k) => ({
    key: k,
    label: monthLabel(k),
    created: orders.filter((o) => monthKey(o.createdAt) === k).length,
    completed: orders.filter((o) => o.completedAt && monthKey(o.completedAt) === k).length,
  }));
}

export function pendingByEmployee(tasks: Task[], users: User[]) {
  const rows = users.filter((u) => u.role !== "super_admin").map((u) => {
    const mine = tasks.filter((t) => t.assigneeId === u.id && openTask(t));
    return { id: u.id, name: u.name, department: u.department, pending: mine.length, overdue: mine.filter((t) => t.status === "Overdue").length };
  });
  return rows.sort((a, b) => b.pending - a.pending || a.name.localeCompare(b.name));
}

export const PROCUREMENT_STEPS = ["Not started", "Purchase request raised", "PO issued", "In transit", "Delivered"] as const;
export const procurementStatus = (orders: Order[]) => {
  const rel = orders.filter((o) => isLive(o) && o.stage >= 10 && o.stage <= 12);
  return PROCUREMENT_STEPS.map((status) => ({ status, count: rel.filter((o) => o.procurement.status === status).length }));
};

export const installationProgress = (orders: Order[]) =>
  orders.filter((o) => isLive(o) && o.stage === 12).map((o) => ({ id: o.id, customer: o.customerName, progress: o.installation.progress, status: o.installation.status }))
    .sort((a, b) => b.progress - a.progress);
