"use client";
import * as React from "react";
import { useStore } from "@/store/useStore";
import { KpiRow, Stat, OrderMiniList, TaskMiniList, ActivityPanel } from "./parts";
import { CompletedCard, StatusCard, VolumeCard, WorkloadCard } from "@/components/charts/ReportCharts";
import { isDelayed, isLive, kpis } from "@/lib/analytics";

const REVIEW_STAGES = [6, 11, 13];

export function SuperAdminDashboard() {
  const orders = useStore((s) => s.orders);
  const tasks = useStore((s) => s.tasks);
  const d = React.useMemo(() => {
    const k = kpis(orders, tasks);
    return {
      k,
      recent: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
      approvals: orders.filter((o) => isLive(o) && REVIEW_STAGES.includes(o.stage)),
      overdue: tasks.filter((t) => t.status === "Overdue"),
      delayed: orders.filter(isDelayed),
    };
  }, [orders, tasks]);
  return (
    <>
      <KpiRow>
        <Stat label="Open orders" value={d.k.active} note={`${d.k.total} orders in total`} />
        <Stat label="Completed" value={d.k.completed} tone="ok" note="Handed over so far" />
        <Stat label="Delayed orders" value={d.delayed.length} tone={d.delayed.length ? "bad" : undefined} note="Past their target date" />
        <Stat label="Overdue tasks" value={d.overdue.length} tone={d.overdue.length ? "bad" : undefined} note={`${d.k.pendingTasks} tasks pending in all`} />
      </KpiRow>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <VolumeCard orders={orders} />
        <WorkloadCard orders={orders} tasks={tasks} />
        <StatusCard orders={orders} />
        <CompletedCard orders={orders} />
        <OrderMiniList title="Recent orders" orders={d.recent} empty="No orders yet." href="/orders" />
        <OrderMiniList title="Waiting for a decision" orders={d.approvals} empty="No order is waiting for approval." />
        <TaskMiniList title="Overdue tasks" tasks={d.overdue} empty="Nothing is overdue." />
        <ActivityPanel />
      </div>
    </>
  );
}
