"use client";
import * as React from "react";
import { useStore } from "@/store/useStore";
import { KpiRow, Stat, OrderMiniList, TaskMiniList, ActivityPanel } from "./parts";
import { isOpenTask } from "@/lib/selectors";

export function SalesDashboard() {
  const orders = useStore((s) => s.orders);
  const tasks = useStore((s) => s.tasks);
  const d = React.useMemo(() => {
    const enquiries = orders.filter((o) => o.stage === 1 && o.status === "Active");
    const drafts = orders.filter((o) => o.stage === 2 && o.status === "Active");
    const approval = orders.filter((o) => o.stage === 6 && o.status === "Active");
    const revisions = orders.filter((o) => o.status === "Revision Required" || o.status === "Rejected");
    const myTasks = tasks.filter((t) => t.department === "Sales" && isOpenTask(t));
    return { enquiries, drafts, approval, revisions, myTasks, overdue: myTasks.filter((t) => t.status === "Overdue") };
  }, [orders, tasks]);
  return (
    <>
      <KpiRow>
        <Stat label="Open enquiries" value={d.enquiries.length} note="Waiting to become orders" />
        <Stat label="Draft orders" value={d.drafts.length} note="Not yet sent to Technical" />
        <Stat label="Awaiting customer approval" value={d.approval.length} note="Proposal is with the customer" />
        <Stat label="Overdue tasks" value={d.overdue.length} tone={d.overdue.length ? "bad" : undefined} note="Sales tasks past due" />
      </KpiRow>
      <div className="grid gap-5 lg:grid-cols-2">
        <OrderMiniList title="Enquiries to follow up" orders={d.enquiries} empty="No open enquiries." href="/sales/enquiries/new" />
        <OrderMiniList title="Proposals awaiting the customer" orders={d.approval} empty="No proposals are waiting." href="/sales/proposals" />
        <TaskMiniList title="Your open tasks" tasks={d.myTasks} empty="Nothing to do right now." />
        <OrderMiniList title="Sent back for revision" orders={d.revisions} empty="No orders are in revision." />
        <div className="lg:col-span-2"><ActivityPanel title="Recent activity" /></div>
      </div>
    </>
  );
}
