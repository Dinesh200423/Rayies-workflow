"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lightbulb, X } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { useTips } from "./tips";
import { ROLE_GUIDE, STAGE_GUIDE } from "@/workflow/guide";
import { ROLE_LABEL, STAGE_WORKSPACE, departmentRole, stageOf } from "@/workflow/config";
import { canOpen } from "@/lib/permissions";
import { fmtDate } from "@/lib/format";
import { isOverdue } from "@/config/mockClock";

/** The single most useful thing for this person to do next, in plain words. */
export function NextStepCard() {
  const user = useCurrentUser();
  const tasks = useStore((s) => s.tasks);
  const orders = useStore((s) => s.orders);
  const pick = React.useMemo(() => {
    const open = tasks.filter((t) => t.status !== "Completed" && (user.role === "super_admin" || departmentRole(t.department) === user.role));
    const visible = open.filter((t) => user.role !== "product_execution" || orders.find((o) => o.id === t.orderId)?.peAvailable);
    const key = (t: (typeof visible)[number]) => [t.assigneeId === user.id ? 0 : 1, isOverdue(t.dueDate) ? 0 : 1, t.dueDate].join("|");
    return [...visible].sort((a, b) => key(a).localeCompare(key(b)))[0];
  }, [tasks, orders, user.id, user.role]);
  const order = pick ? orders.find((o) => o.id === pick.orderId) : undefined;

  if (!pick || !order) {
    return (
      <Panel title="Your next step" className="h-full">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-ok" aria-hidden />
          <div>
            <p className="font-display text-base font-semibold">You are all caught up</p>
            <p className="mt-1 text-sm text-muted">Nothing is waiting for you right now. New work shows up here when another team hands an order over.</p>
          </div>
        </div>
      </Panel>
    );
  }
  const onStage = pick.stage === order.stage;
  const work = onStage ? STAGE_WORKSPACE[order.stage] : undefined;
  const useWorkScreen = !!work && order.stage >= 3 && canOpen(user.role, work);
  const href = useWorkScreen ? `${work}?order=${order.id}` : `/orders/detail?id=${order.id}`;
  return (
    <Panel title="Your next step" className="h-full">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between" data-testid="next-step">
        <div className="flex min-w-0 flex-col gap-2">
          <div>
            <p className="font-display text-lg font-semibold leading-snug">{pick.title}</p>
            <p className="mt-0.5 text-sm text-muted">{order.id} · {order.customerName} · due {fmtDate(pick.dueDate)}</p>
          </div>
          <div className="flex flex-wrap gap-2"><StatusBadge status={isOverdue(pick.dueDate) && pick.status !== "Completed" ? "Overdue" : pick.status} /><StatusBadge status={pick.priority} /></div>
          {onStage && <p className="max-w-2xl text-sm">{STAGE_GUIDE[order.stage].todo}</p>}
        </div>
        <div className="shrink-0"><Link href={href} className="touch inline-flex items-center gap-2 rounded-md bg-signal px-4 text-sm font-medium text-white hover:bg-signal-dark">{useWorkScreen ? "Start this step" : "Open the order"}<ArrowRight className="size-4" aria-hidden /></Link></div>
      </div>
    </Panel>
  );
}

/** A short, closable how-to for the signed-in role. It never blocks the page. */
export function GettingStarted() {
  const user = useCurrentUser();
  const { loaded, hidden, load, hide } = useTips();
  React.useEffect(() => load(), [load]);
  if (!loaded || hidden.includes(user.role)) return null;
  const g = ROLE_GUIDE[user.role];
  return (
    <section aria-labelledby="gs-title" className="rounded-lg border border-signal/30 bg-signal-soft p-5" data-testid="getting-started">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-signal-dark" aria-hidden />
          <div>
            <h2 id="gs-title" className="font-display text-base font-semibold">New here? Start with these {g.steps.length} steps</h2>
            <p className="mt-0.5 text-sm text-text">{ROLE_LABEL[user.role]}: {g.summary}</p>
          </div>
        </div>
        <button className="touch -m-2 inline-flex items-center justify-center rounded-md hover:bg-white/60" aria-label="Hide getting started tips" onClick={() => hide(user.role)}><X className="size-5" aria-hidden /></button>
      </div>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {g.steps.map((s, i) => (
          <li key={i} className="flex gap-3 rounded-md bg-white/70 p-3 text-sm"><span className="tnum flex size-6 shrink-0 items-center justify-center rounded-full bg-signal text-xs font-semibold text-white" aria-hidden>{i + 1}</span><span>{s}</span></li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/help" className="touch inline-flex items-center rounded-md border border-signal/40 bg-white px-4 text-sm font-medium text-signal-dark hover:bg-paper">Read the full guide</Link>
        <Button variant="ghost" size="sm" onClick={() => hide(user.role)}>Hide these tips</Button>
      </div>
    </section>
  );
}

/** Where an order is right now and what has to happen for it to move on. */
export function StageBrief({ orderStage, orderStatus, assignee, orderId }: { orderStage: number; orderStatus: string; assignee: string; orderId: string }) {
  const user = useCurrentUser();
  if (orderStatus === "Closed" || orderStatus === "Cancelled") {
    return <p className="mb-5 rounded-lg border border-line bg-surface p-4 text-sm" data-testid="stage-brief">This order is {orderStatus.toLowerCase()}. You can still read everything about it below.</p>;
  }
  const st = stageOf(orderStage);
  const g = STAGE_GUIDE[orderStage];
  const next = st.nextStage ? stageOf(st.nextStage) : null;
  const work = STAGE_WORKSPACE[orderStage];
  const mine = st.allowedRoles.includes(user.role) || user.role === "super_admin";
  return (
    <section className="mb-5 rounded-lg border border-sun/50 bg-sun-soft p-4" aria-label="What to do now" data-testid="stage-brief">
      <p className="text-sm font-semibold text-sun-ink">{mine ? "It is your turn" : `Waiting for ${st.department}`}</p>
      <p className="mt-1 text-sm text-text"><strong>{orderStage}. {st.name}</strong> is with {st.department} ({assignee}). {g.what}</p>
      <p className="mt-1 text-sm text-text"><strong>To move on:</strong> {g.todo}{next ? ` The next stage is ${next.id}. ${next.name}, handled by ${next.department}.` : ""}</p>
      {mine && work && orderStage >= 3 && canOpen(user.role, work) && (
        <Link href={`${work}?order=${orderId}`} className="touch mt-2 inline-flex items-center gap-2 text-sm font-medium text-signal-dark underline">Open the working screen<ArrowRight className="size-4" aria-hidden /></Link>
      )}
    </section>
  );
}
