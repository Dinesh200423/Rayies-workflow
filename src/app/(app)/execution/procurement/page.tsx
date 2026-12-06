"use client";
import * as React from "react";
import type { Order, ProcurementRecord } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.peAvailable && o.stage >= 9 && o.stage <= 11 && o.status !== "Cancelled";
const FLOW: ProcurementRecord["status"][] = ["Not started", "Purchase request raised", "PO issued", "In transit", "Delivered"];

function ProcurementForm({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "procurement", [10]);
  const save = useSaveRecord(order, "procurement");
  const [p, setP] = React.useState<ProcurementRecord>(order.procurement);
  React.useEffect(() => setP(order.procurement), [order.procurement]);
  const dirty = JSON.stringify(p) !== JSON.stringify(order.procurement);
  useReportDirty(dirty);
  const needsPo = (p.status === "PO issued" || p.status === "In transit" || p.status === "Delivered") && (!p.supplier.trim() || !p.poRef.trim());
  return (
    <Panel title="Procurement" action={<StatusBadge status={order.procurement.status} />}>
      <ReadOnlyNote reason={reason} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" htmlFor="pc-status"><Select id="pc-status" value={p.status} disabled={!editable} onChange={(e) => setP({ ...p, status: e.target.value as ProcurementRecord["status"] })}>{FLOW.map((s) => <option key={s}>{s}</option>)}</Select></Field>
        <Field label="Supplier" htmlFor="pc-supplier"><Input id="pc-supplier" value={p.supplier} disabled={!editable} onChange={(e) => setP({ ...p, supplier: e.target.value })} /></Field>
        <Field label="PO reference" htmlFor="pc-po"><Input id="pc-po" value={p.poRef} disabled={!editable} onChange={(e) => setP({ ...p, poRef: e.target.value })} /></Field>
        <Field label="Expected delivery" htmlFor="pc-date"><Input id="pc-date" type="date" value={p.expectedDelivery} disabled={!editable} onChange={(e) => setP({ ...p, expectedDelivery: e.target.value })} /></Field>
      </div>
      {needsPo && <p role="alert" className="mt-3 text-sm font-medium text-bad">Add the supplier and PO reference before moving past “Purchase request raised”.</p>}
      <div className="mt-5"><p className="mb-1 text-sm font-medium">Materials ({order.procurement.materials.length} lines)</p>
        <ul className="divide-y divide-line text-sm">{order.procurement.materials.map((m) => <li key={m.id} className="flex justify-between py-1.5"><span>{m.item}</span><span className="tnum">{m.qty} {m.unit}</span></li>)}</ul></div>
      {editable && <SaveBar dirty={dirty} disabled={needsPo} label="Save procurement" onSave={() => save((o) => ({ ...o, procurement: p }), `Procurement updated to ${p.status}`)} />}
    </Panel>
  );
}

export default function ProcurementPage() {
  return (
    <OrderWorkspace title="Procurement" subtitle="Raise the purchase request, record the supplier and PO reference, and track delivery. Complete the stage once the material has arrived."
      filter={filter} emptyTitle="Nothing to procure yet" emptyBody="Orders appear here after approvals and subsidy tracking are complete." completeLabel="Complete procurement">
      {(o) => <ProcurementForm order={o} />}
    </OrderWorkspace>
  );
}
