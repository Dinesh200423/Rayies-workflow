"use client";
import * as React from "react";
import type { ApplicationRecord, Order } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.stage >= 8 && o.stage <= 10;
const STATUSES: ApplicationRecord["status"][] = ["Not started", "Drafted", "Submitted", "Query raised", "Approved"];

function Apps({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "applications", [8, 9]);
  const save = useSaveRecord(order, "applications");
  const [apps, setApps] = React.useState<ApplicationRecord[]>(order.applications);
  React.useEffect(() => setApps(order.applications), [order.applications]);
  const dirty = JSON.stringify(apps) !== JSON.stringify(order.applications);
  useReportDirty(dirty);
  const patch = (id: string, p: Partial<ApplicationRecord>) => setApps(apps.map((a) => (a.id === id ? { ...a, ...p } : a)));
  return (
    <Panel title="Applications">
      <ReadOnlyNote reason={reason} />
      {apps.length === 0 ? <EmptyState title="No applications yet" body="Applications are prepared at Documentation and Applications (stage 8)." /> : (
        <ul className="flex flex-col gap-4">
          {apps.map((a) => (
            <li key={a.id} className="grid gap-3 rounded-md border border-line p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end" data-testid="application">
              <p className="font-medium sm:self-center">{a.kind}</p>
              <Field label="Reference" htmlFor={`ref-${a.id}`}><Input id={`ref-${a.id}`} value={a.reference} disabled={!editable} onChange={(e) => patch(a.id, { reference: e.target.value })} /></Field>
              <Field label="Status" htmlFor={`st-${a.id}`}><Select id={`st-${a.id}`} value={a.status} disabled={!editable} onChange={(e) => patch(a.id, { status: e.target.value as ApplicationRecord["status"] })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
              <StatusBadge status={a.status} />
            </li>
          ))}
        </ul>
      )}
      {editable && apps.length > 0 && <SaveBar dirty={dirty} label="Save applications" onSave={() => save((o) => ({ ...o, applications: apps }), "Applications saved")} />}
    </Panel>
  );
}

export default function ApplicationsPage() {
  return (
    <OrderWorkspace title="Applications" subtitle="Track the net metering, subsidy and local authority applications for each order. References are entered by hand."
      filter={filter} emptyTitle="No applications to track" emptyBody="Orders appear here once documentation starts (stage 8)." completeLabel="Complete this stage">
      {(o) => <Apps order={o} />}
    </OrderWorkspace>
  );
}
