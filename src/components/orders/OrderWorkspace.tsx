"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/store/useStore";
import type { ActionKind, Order } from "@/lib/types";
import { PageHeader, Panel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/states";
import { Field, Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { OrderActions } from "./OrderActions";
import { StageTracker } from "./StageTracker";
import { stageOf } from "@/workflow/config";

/**
 * Shared layout for department work screens: pick an order (from the stages this screen handles),
 * then work on its record. The picked order lives in ?order= so links from the order page land on the right one.
 */
export function OrderWorkspace({
  title, subtitle, filter, emptyTitle, emptyBody, children, showActions = true, headerActions, completeLabel, labels,
}: {
  title: string; subtitle: string; filter: (o: Order) => boolean; emptyTitle: string; emptyBody: string;
  children: (order: Order) => React.ReactNode; showActions?: boolean; headerActions?: React.ReactNode; completeLabel?: string; labels?: Partial<Record<ActionKind, string>>;
}) {
  return <React.Suspense fallback={null}><Inner {...{ title, subtitle, filter, emptyTitle, emptyBody, children, showActions, headerActions, completeLabel, labels }} /></React.Suspense>;
}

function Inner({ title, subtitle, filter, emptyTitle, emptyBody, children, showActions, headerActions, completeLabel, labels }: Parameters<typeof OrderWorkspace>[0]) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const all = useStore((s) => s.orders);
  const list = React.useMemo(() => all.filter(filter), [all, filter]);
  const wanted = params.get("order");
  const direct = wanted ? all.find((o) => o.id === wanted) : undefined;
  const order = direct ?? list[0];
  const pick = (id: string) => router.replace(`${pathname}?order=${id}`);

  if (!order) {
    return (<><PageHeader title={title} subtitle={subtitle} /><EmptyState title={emptyTitle} body={emptyBody} action={<Link href="/orders" className="touch inline-flex items-center text-sm font-medium text-signal underline">See all orders</Link>} /></>);
  }
  const inList = list.some((o) => o.id === order.id);
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} actions={headerActions} />
      <div className="mb-5 grid gap-3 rounded-lg border border-line bg-surface p-4 md:grid-cols-[minmax(0,420px)_1fr] md:items-end">
        <Field label={`Order (${list.length} on this screen)`} htmlFor="order-pick">
          <Select id="order-pick" value={order.id} onChange={(e) => pick(e.target.value)}>
            {!inList && <option value={order.id}>{order.id} · {order.customerName} (not at this stage)</option>}
            {list.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.customerName} · {o.capacityKw} kW</option>)}
          </Select>
        </Field>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium" data-testid="ws-stage">{order.stage}. {stageOf(order.stage).name}</span>
          <StatusBadge status={order.status} />
          <Link href={`/orders/detail?id=${order.id}`} className="touch inline-flex items-center font-medium text-signal underline">Open full order</Link>
        </div>
      </div>
      <div className="flex flex-col gap-5" key={order.id}>
        {children(order)}
        {showActions && <Panel title="Actions for this stage"><OrderActions order={order} completeLabel={completeLabel} labels={labels} /></Panel>}
        <Panel title="Stage progress"><StageTracker order={order} /></Panel>
      </div>
    </>
  );
}
