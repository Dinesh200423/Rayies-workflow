"use client";
import * as React from "react";
import type { InspectionRecord, Order } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { ChecklistEditor, ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.peAvailable && o.stage >= 10 && o.stage <= 12 && o.status !== "Cancelled";

function Inspection({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "materialInspection", [11]);
  const save = useSaveRecord(order, "materialInspection");
  const [m, setM] = React.useState<InspectionRecord>(order.materialInspection);
  React.useEffect(() => setM(order.materialInspection), [order.materialInspection]);
  const dirty = JSON.stringify(m) !== JSON.stringify(order.materialInspection);
  useReportDirty(dirty);
  const status = (c: typeof m.checklist): InspectionRecord["status"] => (c.every((i) => i.done) ? "Completed" : c.some((i) => i.done) ? "In progress" : "Not started");
  return (
    <Panel title="Material inspection" action={<StatusBadge status={order.materialInspection.status} />}>
      <ReadOnlyNote reason={reason} />
      <ChecklistEditor label="Inspection checklist" items={m.checklist} disabled={!editable} onChange={(checklist) => setM({ checklist, status: status(checklist) })} />
      {editable && <SaveBar dirty={dirty} label="Save inspection" onSave={() => save((o) => ({ ...o, materialInspection: m }), "Inspection progress saved")} />}
    </Panel>
  );
}

export default function InspectionPage() {
  return (
    <OrderWorkspace title="Material inspection" subtitle="Check delivered material against the purchase order before it goes to site."
      filter={filter} emptyTitle="No material to inspect" emptyBody="Orders appear here after procurement is complete." completeLabel="Pass inspection"
      labels={{ approve: "Pass inspection", reject: "Reject material" }}>
      {(o) => <Inspection order={o} />}
    </OrderWorkspace>
  );
}
