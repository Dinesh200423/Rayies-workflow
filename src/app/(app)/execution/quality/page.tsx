"use client";
import * as React from "react";
import type { Order, QualityRecord } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { ChecklistEditor, ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.peAvailable && o.stage >= 12 && o.stage <= 14 && o.status !== "Cancelled";

function Quality({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "quality", [13]);
  const save = useSaveRecord(order, "quality");
  const [q, setQ] = React.useState<QualityRecord>(order.quality);
  React.useEffect(() => setQ(order.quality), [order.quality]);
  const dirty = JSON.stringify(q) !== JSON.stringify(order.quality);
  useReportDirty(dirty);
  const all = q.checklist.every((c) => c.done);
  return (
    <Panel title="Quality control" action={<StatusBadge status={order.quality.status} />}>
      <ReadOnlyNote reason={reason} />
      {order.quality.status === "Rework required" && order.quality.reworkNotes && (
        <p className="mb-4 rounded-md bg-warn-soft px-3 py-2 text-sm text-warn" data-testid="rework-note">Rework was requested: {order.quality.reworkNotes}</p>
      )}
      <ChecklistEditor label="Quality checklist" items={q.checklist} disabled={!editable} onChange={(checklist) => setQ({ ...q, checklist })} />
      <p className="mt-3 text-sm text-muted">Tick every check, save, then pass quality control. If something fails, send the order back for rework with the reason.</p>
      {editable && <SaveBar dirty={dirty} label={all ? "Save and mark as passed" : "Save checklist"} onSave={() => save((o) => ({ ...o, quality: { ...q, status: all ? "Passed" : q.status === "Rework required" ? "Rework required" : "Not started" } }), all ? "Quality control marked as passed" : "Quality checklist saved")} />}
    </Panel>
  );
}

export default function QualityPage() {
  return (
    <OrderWorkspace title="Quality control" subtitle="Check the finished installation. A failed check sends the order back to Installation for rework."
      filter={filter} emptyTitle="Nothing to check yet" emptyBody="Orders appear here after installation is complete."
      labels={{ approve: "Pass quality check", reject: "Send back for rework", request_revision: "Request a fix" }}>
      {(o) => <Quality order={o} />}
    </OrderWorkspace>
  );
}
