"use client";
import * as React from "react";
import { useStore } from "@/store/useStore";
import { KpiRow, Stat, OrderMiniList, TaskMiniList, ActivityPanel } from "./parts";
import { isOpenTask } from "@/lib/selectors";

export function ExecutionDashboard() {
  const orders = useStore((s) => s.orders);
  const tasks = useStore((s) => s.tasks);
  const d = React.useMemo(() => {
    const live = orders.filter((o) => o.peAvailable && o.status !== "Closed" && o.status !== "Cancelled");
    const at = (a: number, b = a) => live.filter((o) => o.stage >= a && o.stage <= b);
    const my = tasks.filter((t) => t.department === "Product Execution" && isOpenTask(t));
    return { upcoming: at(9), proc: at(10), insp: at(11), install: at(12), qc: at(13), my, overdue: my.filter((t) => t.status === "Overdue") };
  }, [orders, tasks]);
  return (
    <>
      <KpiRow>
        <Stat label="Procurement" value={d.proc.length} note={`${d.upcoming.length} more open soon`} />
        <Stat label="Material inspection" value={d.insp.length} note="Delivered, to be checked" />
        <Stat label="Installation" value={d.install.length} note={`${d.qc.length} waiting for quality control`} />
        <Stat label="Overdue tasks" value={d.overdue.length} tone={d.overdue.length ? "bad" : undefined} note="Whole team" />
      </KpiRow>
      <div className="grid gap-5 lg:grid-cols-2">
        <OrderMiniList title="Procurement" orders={d.proc} empty="Nothing to procure." href="/execution/procurement" />
        <OrderMiniList title="Installation" orders={d.install} empty="No installations running." href="/execution/installation" />
        <OrderMiniList title="Quality control" orders={d.qc} empty="Nothing waiting for quality control." href="/execution/quality" />
        <TaskMiniList title="Product Execution tasks" tasks={d.my} empty="All clear." />
        <div className="lg:col-span-2"><ActivityPanel /></div>
      </div>
    </>
  );
}
