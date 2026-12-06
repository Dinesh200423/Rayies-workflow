"use client";
import * as React from "react";
import type { Order, SubsidyRecord } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";
import { fmtMoney } from "@/lib/format";

const filter = (o: Order) => o.stage >= 8 && o.stage <= 17;
const STAGES = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

function SubsidyForm({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "subsidy", STAGES);
  const save = useSaveRecord(order, "subsidy");
  const [s, setS] = React.useState<SubsidyRecord>(order.subsidy);
  React.useEffect(() => setS(order.subsidy), [order.subsidy]);
  const dirty = JSON.stringify(s) !== JSON.stringify(order.subsidy);
  useReportDirty(dirty);
  return (
    <Panel title="Subsidy eligibility tracking" action={<StatusBadge status={order.subsidy.status} />}>
      <p className="mb-4 rounded-md bg-signal-soft px-3 py-2 text-sm text-signal-dark" data-testid="subsidy-disclaimer">
        Internal tracking only. This screen is not connected to any government portal, and nothing here is submitted anywhere.
      </p>
      <ReadOnlyNote reason={reason} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Eligible" htmlFor="su-el"><Select id="su-el" value={s.eligible} disabled={!editable} onChange={(e) => setS({ ...s, eligible: e.target.value as SubsidyRecord["eligible"] })}><option>Under review</option><option>Yes</option><option>No</option></Select></Field>
        <Field label="Scheme (your own label)" htmlFor="su-scheme"><Input id="su-scheme" value={s.scheme} disabled={!editable} onChange={(e) => setS({ ...s, scheme: e.target.value })} /></Field>
        <Field label="Expected amount (₹)" htmlFor="su-amt" hint={fmtMoney(s.amount)}><Input id="su-amt" type="number" min={0} step={1000} value={s.amount} disabled={!editable} onChange={(e) => setS({ ...s, amount: Math.max(0, Number(e.target.value)) })} /></Field>
        <Field label="Tracking status" htmlFor="su-st"><Select id="su-st" value={s.status} disabled={!editable} onChange={(e) => setS({ ...s, status: e.target.value as SubsidyRecord["status"] })}>
          {["Not started", "Under review", "Internally approved", "Disbursement awaited", "Received"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Notes" htmlFor="su-notes" className="sm:col-span-2"><Textarea id="su-notes" value={s.notes} disabled={!editable} onChange={(e) => setS({ ...s, notes: e.target.value })} /></Field>
      </div>
      {editable && <SaveBar dirty={dirty} label="Save subsidy tracking" onSave={() => save((o) => ({ ...o, subsidy: s }), "Subsidy tracking saved")} />}
    </Panel>
  );
}

export default function SubsidyPage() {
  return (
    <OrderWorkspace title="Subsidy tracking" subtitle="Keep an internal record of subsidy eligibility and status for each order."
      filter={filter} emptyTitle="No orders to track" emptyBody="Orders appear here after documentation starts." completeLabel="Complete this stage">
      {(o) => <SubsidyForm order={o} />}
    </OrderWorkspace>
  );
}
