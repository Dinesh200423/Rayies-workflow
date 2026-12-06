"use client";
import * as React from "react";
import { useStore } from "@/store/useStore";
import { KpiRow, Stat, OrderMiniList, TaskMiniList, ActivityPanel } from "./parts";
import { isOpenTask } from "@/lib/selectors";

export function AdminDashboard() {
  const orders = useStore((s) => s.orders);
  const tasks = useStore((s) => s.tasks);
  const docs = useStore((s) => s.documents);
  const d = React.useMemo(() => {
    const live = orders.filter((o) => o.status !== "Closed" && o.status !== "Cancelled");
    const at = (a: number, b: number) => live.filter((o) => o.stage >= a && o.stage <= b);
    const liveIds = new Set(live.map((o) => o.id));
    const my = tasks.filter((t) => t.department === "Admin" && isOpenTask(t));
    return {
      docsCheck: docs.filter((x) => x.status === "Uploaded" && liveIds.has(x.orderId)).length, docsRejected: docs.filter((x) => x.status === "Rejected" && liveIds.has(x.orderId)).length,
      docOrders: at(7, 9), subsidy: at(8, 9), handover: at(16, 17), my, overdue: my.filter((t) => t.status === "Overdue"),
      closed: orders.filter((o) => o.status === "Closed").length,
    };
  }, [orders, tasks, docs]);
  return (
    <>
      <KpiRow>
        <Stat label="Documents to verify" value={d.docsCheck} note={`${d.docsRejected} rejected, waiting for a new upload`} />
        <Stat label="Orders in documentation" value={d.docOrders.length} note="Stages 7 to 9" />
        <Stat label="Handover in progress" value={d.handover.length} note={`${d.closed} orders closed so far`} />
        <Stat label="Overdue tasks" value={d.overdue.length} tone={d.overdue.length ? "bad" : undefined} note="Whole Admin team" />
      </KpiRow>
      <div className="grid gap-5 lg:grid-cols-2">
        <OrderMiniList title="Documentation and applications" orders={d.docOrders} empty="No orders in documentation." href="/admin/documents" />
        <OrderMiniList title="Approvals and subsidy" orders={d.subsidy} empty="Nothing waiting on approvals." href="/admin/subsidy" />
        <OrderMiniList title="Handover" orders={d.handover} empty="No orders at handover." href="/admin/handover" />
        <TaskMiniList title="Admin team tasks" tasks={d.my} empty="All clear." />
        <div className="lg:col-span-2"><ActivityPanel /></div>
      </div>
    </>
  );
}
