"use client";
import * as React from "react";
import { ChartCard } from "./ChartCard";
import { Columns, HBars, Trend } from "./Charts";
import { DEPT_COLOR, SERIES } from "./palette";
import { DEPARTMENTS } from "@/workflow/config";
import { byDepartment, byStage, byStatus, installationProgress, monthly, pendingByEmployee, procurementStatus } from "@/lib/analytics";
import type { Order, Task, User } from "@/lib/types";
import { EmptyState } from "@/components/ui/states";

const deptLegend = DEPARTMENTS.map((d) => ({ label: d, color: DEPT_COLOR[d] }));
const none = <EmptyState title="No data for these filters" body="Try a longer period or clear the filters." />;

export function StageCard({ orders }: { orders: Order[] }) {
  const rows = byStage(orders);
  const total = rows.reduce((a, r) => a + r.count, 0);
  const busiest = [...rows].sort((a, b) => b.count - a.count)[0];
  return (
    <ChartCard
      title="Open orders by stage"
      takeaway={total ? `${total} open orders. Most are at ${busiest.stage}. ${busiest.name} (${busiest.count}). Colour shows which team holds the stage.` : "There are no open orders in this view."}
      legend={deptLegend}
      table={{ head: ["Stage", "Team", "Open orders"], rows: rows.map((r) => [`${r.stage}. ${r.name}`, r.department, r.count]) }}
    >
      {total ? <HBars data={rows.map((r) => ({ name: `${r.stage}. ${r.short}`, count: r.count, department: r.department }))} series={[{ key: "count", label: "Open orders", color: SERIES.primary }]} colorOf={(r) => DEPT_COLOR[r.department as keyof typeof DEPT_COLOR]} labelWidth={112} /> : none}
    </ChartCard>
  );
}

export function WorkloadCard({ orders, tasks }: { orders: Order[]; tasks: Task[] }) {
  const rows = byDepartment(orders, tasks);
  const open = rows.reduce((a, r) => a + r.open, 0);
  const top = [...rows].sort((a, b) => b.open - a.open)[0];
  return (
    <ChartCard
      title="Open tasks by team"
      takeaway={open ? `${open} tasks are open. ${top.department} has the most (${top.open}).` : "No open tasks in this view."}
      table={{ head: ["Team", "Open tasks", "Overdue", "Open orders"], rows: rows.map((r) => [r.department, r.open, r.overdue, r.orders]) }}
    >
      {open ? <Columns data={rows.map((r) => ({ name: r.department, open: r.open }))} series={[{ key: "open", label: "Open tasks", color: SERIES.primary }]} colorOf={(r) => DEPT_COLOR[r.name as keyof typeof DEPT_COLOR]} /> : none}
    </ChartCard>
  );
}

export function StatusCard({ orders }: { orders: Order[] }) {
  const rows = byStatus(orders);
  return (
    <ChartCard
      title="Orders by status"
      takeaway={rows.length ? rows.map((r) => `${r.count} ${r.status.toLowerCase()}`).join(", ") + "." : "No orders in this view."}
      table={{ head: ["Status", "Orders"], rows: rows.map((r) => [r.status, r.count]) }}
    >
      {rows.length ? <HBars data={rows.map((r) => ({ name: r.status, count: r.count }))} series={[{ key: "count", label: "Orders", color: SERIES.primary }]} labelWidth={124} /> : none}
    </ChartCard>
  );
}

export function VolumeCard({ orders, span = 6 }: { orders: Order[]; span?: number }) {
  const rows = monthly(orders, span);
  const created = rows.reduce((a, r) => a + r.created, 0);
  const completed = rows.reduce((a, r) => a + r.completed, 0);
  return (
    <ChartCard
      title="Orders started and completed each month"
      takeaway={`${created} orders started and ${completed} completed in the last ${span} months.`}
      legend={[{ label: "Started", color: SERIES.primary }, { label: "Completed", color: SERIES.second }]}
      table={{ head: ["Month", "Started", "Completed"], rows: rows.map((r) => [r.label, r.created, r.completed]) }}
    >
      <Trend data={rows} series={[{ key: "created", label: "Started", color: SERIES.primary }, { key: "completed", label: "Completed", color: SERIES.second }]} />
    </ChartCard>
  );
}

export function CompletedCard({ orders, span = 6 }: { orders: Order[]; span?: number }) {
  const rows = monthly(orders, span);
  const total = rows.reduce((a, r) => a + r.completed, 0);
  return (
    <ChartCard
      title="Projects completed each month"
      takeaway={total ? `${total} projects were handed over in the last ${span} months.` : `No project was handed over in the last ${span} months.`}
      table={{ head: ["Month", "Completed projects"], rows: rows.map((r) => [r.label, r.completed]) }}
    >
      <Columns data={rows.map((r) => ({ name: r.label, completed: r.completed }))} series={[{ key: "completed", label: "Completed projects", color: SERIES.primary }]} />
    </ChartCard>
  );
}

export function EmployeeCard({ tasks, users }: { tasks: Task[]; users: User[] }) {
  const rows = pendingByEmployee(tasks, users).filter((r) => r.pending > 0);
  const late = rows.reduce((a, r) => a + r.overdue, 0);
  return (
    <ChartCard
      title="Pending tasks by person"
      takeaway={rows.length ? `${rows.reduce((a, r) => a + r.pending, 0)} tasks are pending. ${late} of them are overdue.` : "Nobody has pending tasks."}
      legend={[{ label: "On time", color: SERIES.primary }, { label: "Overdue", color: SERIES.alert }]}
      table={{ head: ["Person", "Team", "Pending", "Overdue"], rows: rows.map((r) => [r.name, r.department, r.pending, r.overdue]) }}
    >
      {rows.length ? <HBars data={rows.map((r) => ({ name: r.name, ontime: r.pending - r.overdue, overdue: r.overdue }))} series={[{ key: "ontime", label: "On time", color: SERIES.primary }, { key: "overdue", label: "Overdue", color: SERIES.alert }]} labelWidth={116} /> : none}
    </ChartCard>
  );
}

export function ProcurementCard({ orders }: { orders: Order[] }) {
  const rows = procurementStatus(orders);
  const total = rows.reduce((a, r) => a + r.count, 0);
  return (
    <ChartCard
      title="Procurement status"
      takeaway={total ? `${total} orders are between procurement and installation.` : "No orders are in procurement right now."}
      table={{ head: ["Status", "Orders"], rows: rows.map((r) => [r.status, r.count]) }}
    >
      {total ? <Columns data={rows.map((r) => ({ name: r.status === "Purchase request raised" ? "Requested" : r.status, count: r.count }))} series={[{ key: "count", label: "Orders", color: SERIES.primary }]} /> : none}
    </ChartCard>
  );
}

export function InstallationCard({ orders }: { orders: Order[] }) {
  const rows = installationProgress(orders);
  return (
    <ChartCard
      title="Installation progress"
      takeaway={rows.length ? `${rows.length} installations are under way.` : "No installation is under way."}
      table={{ head: ["Order", "Customer", "Status", "Progress"], rows: rows.map((r) => [r.id, r.customer, r.status, `${r.progress}%`]) }}
    >
      {rows.length ? <HBars data={rows.map((r) => ({ name: r.id, progress: r.progress }))} series={[{ key: "progress", label: "Progress", color: SERIES.primary }]} suffix="%" max={100} labelWidth={96} /> : none}
    </ChartCard>
  );
}
