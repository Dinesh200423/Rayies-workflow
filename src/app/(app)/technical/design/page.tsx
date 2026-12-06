"use client";
import * as React from "react";
import type { Order, ProposalRecord } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { useReportDirty, ReadOnlyNote, SaveBar, useEditable, useSaveRecord } from "@/components/records/shared";
import { fmtMoney } from "@/lib/format";

const filter = (o: Order) => o.stage >= 5 && o.stage <= 6;

function DesignForm({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "proposal", [5]);
  const save = useSaveRecord(order, "proposal");
  const [p, setP] = React.useState<ProposalRecord>(order.proposal);
  React.useEffect(() => setP(order.proposal), [order.proposal]);
  const dirty = JSON.stringify(p) !== JSON.stringify(order.proposal);
  useReportDirty(dirty);
  const num = (k: "panels" | "estimatedYield" | "price" | "paybackYears" | "subsidyAmount", label: string, step = 1) => (
    <Field label={label} htmlFor={`pr-${k}`}>
      <Input id={`pr-${k}`} type="number" min={0} step={step} value={p[k]} disabled={!editable} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })} />
    </Field>
  );
  const suggest = () => {
    const kw = p.systemKw;
    setP({ ...p, panels: Math.ceil((kw * 1000) / 540), inverter: kw >= 20 ? "Three-phase string inverter" : "Single-phase string inverter", estimatedYield: Math.round(kw * 1450), price: Math.round(kw * 48500), paybackYears: order.siteType === "Residential" ? 4.5 : 5.2, subsidyAmount: order.siteType === "Residential" ? Math.min(kw, 3) * 18000 : 0 });
  };
  return (
    <Panel title="System design and proposal" action={<StatusBadge status={order.proposal.status} />}>
      <ReadOnlyNote reason={reason} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="System size (kW)" htmlFor="pr-kw"><Input id="pr-kw" type="number" min={1} value={p.systemKw} disabled={!editable} onChange={(e) => setP({ ...p, systemKw: Number(e.target.value) })} /></Field>
        {num("panels", "Number of panels (540 Wp)")}
        <Field label="Inverter" htmlFor="pr-inv">
          <Select id="pr-inv" value={p.inverter} disabled={!editable} onChange={(e) => setP({ ...p, inverter: e.target.value })}>
            <option value="">Choose an inverter</option><option>Single-phase string inverter</option><option>Three-phase string inverter</option><option>Hybrid inverter with battery</option>
          </Select>
        </Field>
        {num("estimatedYield", "Estimated yield (kWh per year)")}
        {num("price", "Price (₹)", 1000)}
        {num("paybackYears", "Payback (years)", 0.1)}
        {num("subsidyAmount", "Subsidy estimate (₹, internal)", 1000)}
        <p className="self-end text-sm text-muted">Price shown to the customer: <strong className="text-text">{fmtMoney(p.price)}</strong></p>
      </div>
      {editable && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" onClick={suggest}>Suggest from system size</Button>
          <SaveBar dirty={dirty} label="Save proposal" onSave={() => save((o) => ({ ...o, proposal: { ...p, status: p.status === "Not started" ? "Draft" : p.status }, value: p.price || o.value }), "Proposal saved")} />
        </div>
      )}
    </Panel>
  );
}

export default function DesignPage() {
  return (
    <OrderWorkspace title="Design and proposal" subtitle="Size the system and prepare the techno-commercial proposal. Submitting sends it to Sales for the customer's decision."
      filter={filter} emptyTitle="No designs waiting" emptyBody="Orders appear here once feasibility is submitted." completeLabel="Submit technical assessment">
      {(o) => <DesignForm order={o} />}
    </OrderWorkspace>
  );
}
