"use client";
import * as React from "react";
import type { HandoverRecord, Order } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { ChecklistEditor, ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";
import { stageOf } from "@/workflow/config";

const filter = (o: Order) => o.stage >= 16;

function HandoverForm({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "handover", [17]);
  const save = useSaveRecord(order, "handover");
  const [h, setH] = React.useState<HandoverRecord>(order.handover);
  React.useEffect(() => setH(order.handover), [order.handover]);
  const dirty = JSON.stringify(h) !== JSON.stringify(order.handover);
  useReportDirty(dirty);
  const status = (items: typeof h.checklist): HandoverRecord["status"] => (items.every((i) => i.done) ? "Completed" : items.some((i) => i.done) ? "In progress" : "Not started");
  return (
    <Panel title="Handover checklist" action={<StatusBadge status={order.handover.status} />}>
      {order.stage === 16 && <p className="mb-4 rounded-md bg-neutral-soft px-3 py-2 text-sm">This order is at {stageOf(16).name}. The checklist opens at Handover (stage 17).</p>}
      {order.stage === 18 && <p className="mb-4 rounded-md bg-ok-soft px-3 py-2 text-sm text-ok" data-testid="closed-note">Handover is complete and the order is closed. Only after-sales follow-up remains.</p>}
      <ReadOnlyNote reason={order.stage === 16 ? "" : reason} />
      <ChecklistEditor label="Handover items" items={h.checklist} disabled={!editable} onChange={(checklist) => setH({ checklist, status: status(checklist) })} />
      {editable && <SaveBar dirty={dirty} label="Save handover" onSave={() => save((o) => ({ ...o, handover: h }), "Handover progress saved")} />}
    </Panel>
  );
}

export default function HandoverPage() {
  return (
    <OrderWorkspace title="Handover" subtitle="Finish the final documents, then work through the handover checklist with the customer. Completing it closes the order."
      filter={filter} emptyTitle="Nothing ready for handover" emptyBody="Orders appear here after meter and grid sync is complete." completeLabel="Complete this stage">
      {(o) => <HandoverForm order={o} />}
    </OrderWorkspace>
  );
}
