"use client";
import * as React from "react";
import type { InstallationRecord, Order } from "@/lib/types";
import { useStore } from "@/store/useStore";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { ChecklistEditor, FilePicker, ReadOnlyNote, SaveBar, useEditable, useReportDirty, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.peAvailable && o.stage >= 11 && o.stage <= 13 && o.status !== "Cancelled";

function Installation({ order }: { order: Order }) {
  const users = useStore((s) => s.users);
  const teamNames = React.useMemo(() => users.filter((u) => u.active && u.title === "Installation Executive").map((u) => u.name), [users]);
  const { editable, reason } = useEditable(order, "installation", [12]);
  const save = useSaveRecord(order, "installation");
  const [i, setI] = React.useState<InstallationRecord>(order.installation);
  React.useEffect(() => setI(order.installation), [order.installation]);
  const dirty = JSON.stringify(i) !== JSON.stringify(order.installation);
  useReportDirty(dirty);
  const badDates = !!i.startDate && !!i.endDate && i.endDate < i.startDate;
  const derive = (next: InstallationRecord): InstallationRecord => ({ ...next, status: next.progress >= 100 && next.checklist.every((c) => c.done) ? "Completed" : next.progress > 0 || next.checklist.some((c) => c.done) ? "In progress" : next.startDate ? "Scheduled" : "Not started" });
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Installation plan" action={<StatusBadge status={order.installation.status} />}>
        <ReadOnlyNote reason={reason} />
        <div className="flex flex-col gap-4">
          <Field label="Installation team" htmlFor="in-team"><Select id="in-team" value={i.team} disabled={!editable} onChange={(e) => setI(derive({ ...i, team: e.target.value }))}>
            <option value="">Choose a team lead</option>{teamNames.map((n) => <option key={n}>{n}</option>)}{i.team && !teamNames.includes(i.team) && <option>{i.team}</option>}</Select></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" htmlFor="in-start"><Input id="in-start" type="date" value={i.startDate} disabled={!editable} onChange={(e) => setI(derive({ ...i, startDate: e.target.value }))} /></Field>
            <Field label="End date" htmlFor="in-end" error={badDates ? "The end date is before the start date." : undefined}><Input id="in-end" type="date" value={i.endDate} disabled={!editable} onChange={(e) => setI({ ...i, endDate: e.target.value })} aria-invalid={badDates} /></Field>
          </div>
          <Field label={`Progress: ${i.progress}%`} htmlFor="in-progress">
            <input id="in-progress" type="range" min={0} max={100} step={5} value={i.progress} disabled={!editable} onChange={(e) => setI(derive({ ...i, progress: Number(e.target.value) }))} className="h-11 w-full accent-[#1F5FBF]" />
          </Field>
          <FilePicker id="in-photos" label="Installation photos" multiple accept="image/*" names={i.photos} disabled={!editable} onAdd={(n) => setI({ ...i, photos: [...i.photos, ...n] })} onRemove={(n) => setI({ ...i, photos: i.photos.filter((p) => p !== n) })} />
        </div>
      </Panel>
      <Panel title="Installation checklist">
        <ChecklistEditor label="On-site checklist" items={i.checklist} disabled={!editable} onChange={(checklist) => setI(derive({ ...i, checklist }))} />
      </Panel>
      {editable && <div className="lg:col-span-2"><SaveBar dirty={dirty} disabled={badDates} label="Save installation" onSave={() => save((o) => ({ ...o, installation: i }), `Installation progress saved at ${i.progress}%`)} /></div>}
    </div>
  );
}

export default function InstallationPage() {
  return (
    <OrderWorkspace title="Installation" subtitle="Assign the team, set the dates, update progress and tick the on-site checklist. Complete the stage when progress is 100%."
      filter={filter} emptyTitle="Nothing to install yet" emptyBody="Orders appear here after material inspection is passed." completeLabel="Complete installation">
      {(o) => <Installation order={o} />}
    </OrderWorkspace>
  );
}
