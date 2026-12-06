"use client";
import * as React from "react";
import type { Order, SurveyRecord } from "@/lib/types";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { Panel } from "@/components/ui/panel";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { useReportDirty, ChecklistEditor, FilePicker, ReadOnlyNote, SaveBar, useEditable, useSaveRecord } from "@/components/records/shared";

const filter = (o: Order) => o.stage === 3 || (o.stage > 3 && o.stage <= 5);

function SurveyForm({ order }: { order: Order }) {
  const { editable, reason } = useEditable(order, "survey", [3]);
  const save = useSaveRecord(order, "survey");
  const [s, setS] = React.useState<SurveyRecord>(order.survey);
  React.useEffect(() => setS(order.survey), [order.survey]);
  const dirty = JSON.stringify(s) !== JSON.stringify(order.survey);
  useReportDirty(dirty);
  const num = (k: "roofArea" | "shadingPct" | "tilt" | "azimuth", label: string, unit: string) => (
    <Field label={`${label} (${unit})`} htmlFor={`sv-${k}`}>
      <Input id={`sv-${k}`} type="number" min={0} value={s[k]} disabled={!editable} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} />
    </Field>
  );
  return (
    <Panel title="Site survey" action={<StatusBadge status={order.survey.status} />}>
      <ReadOnlyNote reason={reason} />
      <div className="grid gap-4 sm:grid-cols-2">
        {num("roofArea", "Usable roof area", "m²")}
        <Field label="Roof type" htmlFor="sv-roofType">
          <Select id="sv-roofType" value={s.roofType} disabled={!editable} onChange={(e) => setS({ ...s, roofType: e.target.value })}>
            <option value="">Choose a roof type</option><option>RCC flat roof</option><option>Metal sheet roof</option><option>Tiled roof</option><option>Ground mount</option>
          </Select>
        </Field>
        {num("shadingPct", "Shading", "%")}
        {num("tilt", "Tilt", "degrees")}
        {num("azimuth", "Azimuth", "degrees")}
      </div>
      <div className="mt-5"><ChecklistEditor label="Survey checklist" items={s.checklist} disabled={!editable} onChange={(checklist) => setS({ ...s, checklist })} /></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <FilePicker id="sv-photos" label="Site photos" multiple accept="image/*" names={s.photos} disabled={!editable} onAdd={(n) => setS({ ...s, photos: [...s.photos, ...n] })} onRemove={(n) => setS({ ...s, photos: s.photos.filter((p) => p !== n) })} />
        <FilePicker id="sv-report" label="Survey report" accept=".pdf,.doc,.docx" names={s.reportName ? [s.reportName] : []} disabled={!editable} onAdd={(n) => setS({ ...s, reportName: n[0] })} onRemove={() => setS({ ...s, reportName: "" })} />
      </div>
      <Field label="Notes" htmlFor="sv-notes" className="mt-5"><Textarea id="sv-notes" value={s.notes} disabled={!editable} onChange={(e) => setS({ ...s, notes: e.target.value })} /></Field>
      {editable && <SaveBar dirty={dirty} label="Save survey" onSave={() => save((o) => ({ ...o, survey: { ...s, status: s.status === "Not started" ? "In progress" : s.status } }), "Survey saved")} />}
    </Panel>
  );
}

export default function SurveyPage() {
  return (
    <OrderWorkspace
      title="Site survey" subtitle="Record the roof, shading and electrical details, attach photos and the report, then submit the survey."
      filter={filter} emptyTitle="No surveys waiting" emptyBody="Orders appear here after Sales submits them to Technical." completeLabel="Submit survey"
    >
      {(o) => <SurveyForm order={o} />}
    </OrderWorkspace>
  );
}
