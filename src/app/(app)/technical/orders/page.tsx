"use client";
import * as React from "react";
import Link from "next/link";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { PageHeader, TableWrap, Td, Th } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { STAGE_WORKSPACE, stageOf } from "@/workflow/config";
import { fmtDate } from "@/lib/format";
import { userName } from "@/lib/selectors";

export default function TechnicalOrders() {
  const user = useCurrentUser();
  const orders = useStore((s) => s.orders);
  const users = useStore((s) => s.users);
  const [mine, setMine] = React.useState(false);
  const rows = React.useMemo(() => orders.filter((o) => stageOf(o.stage).department === "Technical" && o.status !== "Closed" && o.status !== "Cancelled" && (!mine || o.assigneeId === user.id)), [orders, mine, user.id]);
  return (
    <>
      <PageHeader title="Assigned orders" subtitle="Orders that are with Technical right now." actions={
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-[#1F5FBF]" checked={mine} onChange={(e) => setMine(e.target.checked)} />Only mine</label>} />
      {rows.length === 0 ? <EmptyState title="No orders with Technical" body={mine ? "Nothing is assigned to you. Clear “Only mine” to see the whole team." : "New orders arrive when Sales submits them."} /> : (
        <TableWrap label="Assigned orders">
          <caption className="sr-only">Orders with Technical</caption>
          <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Capacity</Th><Th>Stage</Th><Th>Assignee</Th><Th>Due</Th><Th>Status</Th><Th>Work on it</Th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} data-testid="tech-row">
                <Td className="whitespace-nowrap font-medium"><Link className="text-signal underline" href={`/orders/detail?id=${o.id}`}>{o.id}</Link></Td>
                <Td>{o.customerName}</Td><Td className="tnum whitespace-nowrap">{o.capacityKw} kW</Td><Td>{o.stage}. {stageOf(o.stage).name}</Td>
                <Td className="whitespace-nowrap">{userName(users, o.assigneeId)}</Td><Td className="whitespace-nowrap">{fmtDate(o.targetDate)}</Td>
                <Td><StatusBadge status={o.status} /></Td>
                <Td><Link className="touch inline-flex items-center font-medium text-signal underline" href={STAGE_WORKSPACE[o.stage] ? `${STAGE_WORKSPACE[o.stage]}?order=${o.id}` : `/orders/detail?id=${o.id}`}>Open</Link></Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
