"use client";
import * as React from "react";
import { useStore } from "@/store/useStore";
import { KpiRow, Stat, OrderMiniList, TaskMiniList, ActivityPanel } from "./parts";
import { isOpenTask } from "@/lib/selectors";

export function TechnicalDashboard() {
  const orders = useStore((s) => s.orders);
  const tasks = useStore((s) => s.tasks);
  const d = React.useMemo(() => {
    const at = (...s: number[]) => orders.filter((o) => s.includes(o.stage) && o.status !== "Closed" && o.status !== "Cancelled");
    const my = tasks.filter((t) => t.department === "Technical" && isOpenTask(t));
    return { surveys: at(3), feas: at(4), design: at(5), commission: at(14, 15), my, overdue: my.filter((t) => t.status === "Overdue"), revisions: my.filter((t) => t.status === "Revision Required") };
  }, [orders, tasks]);
  return (
    <>
      <KpiRow>
        <Stat label="Surveys to do" value={d.surveys.length} note="Order stage 3" />
        <Stat label="Feasibility and design" value={d.feas.length + d.design.length} note="Stages 4 and 5" />
        <Stat label="Commissioning and grid sync" value={d.commission.length} note="Stages 14 and 15" />
        <Stat label="Overdue tasks" value={d.overdue.length} tone={d.overdue.length ? "bad" : undefined} note={`Whole team. ${d.revisions.length} need revision`} />
      </KpiRow>
      <div className="grid gap-5 lg:grid-cols-2">
        <OrderMiniList title="Site surveys waiting" orders={d.surveys} empty="No surveys waiting." href="/technical/survey" />
        <OrderMiniList title="Design and proposal" orders={d.design} empty="No designs in progress." href="/technical/design" />
        <TaskMiniList title="Technical team tasks" tasks={d.my} empty="All clear." />
        <OrderMiniList title="Commissioning and grid sync" orders={d.commission} empty="Nothing to commission yet." href="/technical/commissioning" />
        <div className="lg:col-span-2"><ActivityPanel /></div>
      </div>
    </>
  );
}
