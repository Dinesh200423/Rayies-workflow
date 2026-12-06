"use client";
import * as React from "react";
import type { MaterialLine, Order } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/states";
import { ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.peAvailable && o.stage <= 11 && o.status !== "Cancelled";

function Materials({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "procurement", [9, 10]);
  const save = useSaveRecord(order, "procurement");
  const [rows, setRows] = React.useState<MaterialLine[]>(order.procurement.materials);
  React.useEffect(() => setRows(order.procurement.materials), [order.procurement.materials]);
  const dirty = JSON.stringify(rows) !== JSON.stringify(order.procurement.materials);
  useReportDirty(dirty);
  const patch = (id: string, p: Partial<MaterialLine>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const invalid = rows.some((r) => !r.item.trim() || !(r.qty > 0));
  return (
    <Panel title="Material requirement">
      <ReadOnlyNote reason={reason} />
      {rows.length === 0 ? <EmptyState title="No materials listed" body="Add the items needed for this system." /> : (
        <ul className="flex flex-col gap-2" data-testid="material-lines">
          {rows.map((r, n) => (
            <li key={r.id} className="grid grid-cols-[1fr_88px_72px_auto] items-center gap-2">
              <Input aria-label={`Item name, line ${n + 1}`} value={r.item} disabled={!editable} onChange={(e) => patch(r.id, { item: e.target.value })} />
              <Input aria-label={`Quantity, line ${n + 1}`} type="number" min={1} value={r.qty} disabled={!editable} onChange={(e) => patch(r.id, { qty: Math.max(0, Number(e.target.value)) })} />
              <Input aria-label={`Unit, line ${n + 1}`} value={r.unit} disabled={!editable} onChange={(e) => patch(r.id, { unit: e.target.value })} />
              <Button variant="ghost" size="sm" disabled={!editable} onClick={() => setRows(rows.filter((x) => x.id !== r.id))} aria-label={`Remove line ${n + 1}`}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      {invalid && <p role="alert" className="mt-3 text-sm font-medium text-bad">Every line needs an item name and a quantity above zero.</p>}
      {editable && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" onClick={() => setRows([...rows, { id: `${order.id}-m${Date.now() % 100000}-${rows.length}`, item: "New item", qty: 1, unit: "nos" }])}>Add a line</Button>
          <SaveBar dirty={dirty} disabled={invalid} label="Save material list" onSave={() => save((o) => ({ ...o, procurement: { ...o.procurement, materials: rows } }), "Material list saved")} />
        </div>
      )}
    </Panel>
  );
}

export default function MaterialsPage() {
  return (
    <OrderWorkspace title="Material requirement" subtitle="Check and adjust the list of materials before ordering. Only orders open to Product Execution appear here."
      filter={filter} showActions={false} emptyTitle="No orders open to Product Execution" emptyBody="Orders open here once Admin has verified the documents.">
      {(o) => <Materials order={o} />}
    </OrderWorkspace>
  );
}
