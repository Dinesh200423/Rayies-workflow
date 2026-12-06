"use client";
import * as React from "react";
import type { FeasibilityRecord, Order } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Select, Textarea } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { useReportDirty, ReadOnlyNote, SaveBar, useEditable, useSaveRecord } from "@/components/records/shared";
import { Checklist } from "@/components/orders/OrderTabs";

const filter = (o: Order) => o.stage >= 4 && o.stage <= 5;

function FeasibilityForm({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "feasibility", [4]);
  const save = useSaveRecord(order, "feasibility");
  const [f, setF] = React.useState<FeasibilityRecord>(order.feasibility);
  React.useEffect(() => setF(order.feasibility), [order.feasibility]);
  const dirty = JSON.stringify(f) !== JSON.stringify(order.feasibility);
  useReportDirty(dirty);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Feasibility" action={<StatusBadge status={f.verdict} />}>
        <ReadOnlyNote reason={reason} />
        <div className="flex flex-col gap-4">
          <Field label="Verdict" htmlFor="fe-verdict">
            <Select id="fe-verdict" value={f.verdict} disabled={!editable} onChange={(e) => setF({ ...f, verdict: e.target.value as FeasibilityRecord["verdict"] })}>
              <option>Pending</option><option>Feasible</option><option>Feasible with changes</option><option>Not feasible</option>
            </Select>
          </Field>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-[#1F5FBF]" checked={f.structuralOk} disabled={!editable} onChange={(e) => setF({ ...f, structuralOk: e.target.checked })} />Roof structure can carry the load</label>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-[#1F5FBF]" checked={f.loadOk} disabled={!editable} onChange={(e) => setF({ ...f, loadOk: e.target.checked })} />Sanctioned electrical load is enough</label>
          <Field label="Notes" htmlFor="fe-notes"><Textarea id="fe-notes" value={f.notes} disabled={!editable} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        </div>
        {editable && <SaveBar dirty={dirty} label="Save feasibility" onSave={() => save((o) => ({ ...o, feasibility: { ...f, status: f.status === "Not started" ? "In progress" : f.status } }), "Feasibility saved")} />}
      </Panel>
      <Panel title="From the site survey" action={<StatusBadge status={order.survey.status} />}>
        <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-muted">Roof area</dt><dd className="font-medium">{order.survey.roofArea} m²</dd></div>
          <div><dt className="text-muted">Shading</dt><dd className="font-medium">{order.survey.shadingPct}%</dd></div>
          <div><dt className="text-muted">Roof type</dt><dd className="font-medium">{order.survey.roofType || "Not recorded"}</dd></div>
          <div><dt className="text-muted">Requested size</dt><dd className="font-medium">{order.capacityKw} kW</dd></div>
        </dl>
        <Checklist items={order.survey.checklist} />
      </Panel>
    </div>
  );
}

export default function FeasibilityPage() {
  return (
    <OrderWorkspace title="Feasibility" subtitle="Check that the roof and the electrical connection can take the system the customer wants."
      filter={filter} emptyTitle="No feasibility checks waiting" emptyBody="Orders appear here after the site survey is submitted." completeLabel="Submit feasibility">
      {(o) => <FeasibilityForm order={o} />}
    </OrderWorkspace>
  );
}
