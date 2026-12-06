"use client";
import * as React from "react";
import type { CommissioningRecord, Order } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Select, Textarea } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { useReportDirty, ChecklistEditor, ReadOnlyNote, SaveBar, useEditable, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.stage >= 13 && o.stage <= 16;

function CommissioningForm({ order }: { order: Order }) {
  const check = useEditable(order, "commissioning", [14]);
  const meter = useEditable(order, "commissioning", [15]);
  const save = useSaveRecord(order, "commissioning");
  const [c, setC] = React.useState<CommissioningRecord>(order.commissioning);
  React.useEffect(() => setC(order.commissioning), [order.commissioning]);
  const dirty = JSON.stringify(c) !== JSON.stringify(order.commissioning);
  useReportDirty(dirty);
  const editable = check.editable || meter.editable;
  const status = (checklist: typeof c.checklist) => (checklist.every((i) => i.done) ? "Completed" : checklist.some((i) => i.done) ? "In progress" : c.status);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Inspection and commissioning checklist" action={<StatusBadge status={order.commissioning.status} />}>
        <ReadOnlyNote reason={check.editable ? "" : check.reason} />
        <ChecklistEditor label="Commissioning checks" items={c.checklist} disabled={!check.editable} onChange={(checklist) => setC({ ...c, checklist, status: status(checklist) as CommissioningRecord["status"] })} />
      </Panel>
      <Panel title="Meter and grid sync" action={<StatusBadge status={order.commissioning.meterStatus} />}>
        <ReadOnlyNote reason={meter.editable ? "" : order.stage < 15 ? "Meter and grid sync opens after commissioning is completed." : meter.reason} />
        <div className="flex flex-col gap-4">
          <Field label="Meter and grid status" htmlFor="cm-meter">
            <Select id="cm-meter" value={c.meterStatus} disabled={!meter.editable} onChange={(e) => setC({ ...c, meterStatus: e.target.value as CommissioningRecord["meterStatus"] })}>
              <option>Not applied</option><option>Applied</option><option>Meter installed</option><option>Grid synced</option>
            </Select>
          </Field>
          <Field label="Grid notes" htmlFor="cm-notes"><Textarea id="cm-notes" value={c.gridNotes} disabled={!meter.editable} onChange={(e) => setC({ ...c, gridNotes: e.target.value })} /></Field>
        </div>
      </Panel>
      {editable && <div className="lg:col-span-2"><SaveBar dirty={dirty} label="Save progress" onSave={() => save((o) => ({ ...o, commissioning: c }), "Commissioning progress saved")} /></div>}
    </div>
  );
}

export default function CommissioningPage() {
  return (
    <OrderWorkspace title="Inspection and commissioning" subtitle="Test the installed system, complete the checklist, then track the meter and grid sync."
      filter={filter} emptyTitle="Nothing to commission yet" emptyBody="Orders appear here after installation is complete." completeLabel="Complete this stage">
      {(o) => <CommissioningForm order={o} />}
    </OrderWorkspace>
  );
}
