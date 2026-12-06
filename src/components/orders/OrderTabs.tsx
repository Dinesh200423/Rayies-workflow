"use client";
import * as React from "react";
import Link from "next/link";
import type { ChecklistItem, Order } from "@/lib/types";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { Panel, KV, TableWrap, Td, Th } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Textarea, Input } from "@/components/ui/field";
import { Timeline } from "./Timeline";
import { fmtDate, fmtDateTime, fmtKw, fmtMoney } from "@/lib/format";
import { stageOf } from "@/workflow/config";
import { isOpenTask, userName } from "@/lib/selectors";
import { canEditRecord } from "@/lib/permissions";
import { toast } from "@/components/ui/toast";

const Open = ({ href, label }: { href: string; label: string }) => (
  <Link href={href} className="touch inline-flex items-center text-sm font-medium text-signal underline">{label}</Link>
);

export function Checklist({ items }: { items: ChecklistItem[] }) {
  const done = items.filter((i) => i.done).length;
  return (
    <div>
      <p className="mb-2 text-sm text-muted tnum">{done} of {items.length} done</p>
      <ul className="flex flex-col gap-1.5">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-2 text-sm">
            <span className={i.done ? "text-ok" : "text-muted"} aria-hidden>{i.done ? "✔" : "○"}</span>
            <span>{i.label}</span>
            <span className="sr-only">{i.done ? "done" : "not done"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CommentsPanel({ order, className }: { order: Order; className?: string }) {
  const allComments = useStore((s) => s.comments);
  const comments = React.useMemo(() => allComments.filter((c) => c.orderId === order.id), [allComments, order.id]);
  const addComment = useStore((s) => s.addComment);
  const [text, setText] = React.useState("");
  return (
      <Panel title="Internal comments" className={className}>
    <form className="mb-4 flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); const r = addComment(order.id, text); if (!r.ok) toast.error(r.error); else { setText(""); toast.success("Comment added"); } }}>
      <label htmlFor="cmt" className="text-sm font-medium">Add an internal comment</label>
      <Textarea id="cmt" value={text} onChange={(e) => setText(e.target.value)} placeholder="Only your team can see this" />
      <div><Button type="submit" variant="secondary">Post comment</Button></div>
    </form>
    {comments.length === 0 ? <p className="text-sm text-muted">No comments yet.</p> : (
      <ul className="flex flex-col gap-3" data-testid="comments">
        {comments.map((c) => (
          <li key={c.id} className="rounded-md bg-paper px-3 py-2 text-sm"><p>{c.text}</p><p className="mt-1 text-xs text-muted">{c.authorName} · {fmtDateTime(c.at)}</p></li>
        ))}
      </ul>
    )}
  </Panel>
  );
}

export function OverviewTab({ order }: { order: Order }) {
  const tasks = useStore((s) => s.tasks);
  const users = useStore((s) => s.users);
  const allDocs = useStore((s) => s.documents);
  const docs = React.useMemo(() => allDocs.filter((d) => d.orderId === order.id), [allDocs, order.id]);
  const updateRecord = useStore((s) => s.updateRecord);
  const user = useCurrentUser();
  const [blocker, setBlocker] = React.useState("");
  const open = tasks.filter((t) => t.orderId === order.id && isOpenTask(t));
  const st = stageOf(order.stage);
  const verified = docs.filter((d) => d.status === "Verified").length;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Order summary">
        <dl className="divide-y divide-line">
          <KV label="Customer">{order.customerName}</KV>
          <KV label="Site">{order.site}, {order.city} ({order.siteType})</KV>
          <KV label="Capacity">{fmtKw(order.capacityKw)}</KV>
          <KV label="Order value">{fmtMoney(order.value)}</KV>
          <KV label="Current stage">{order.stage}. {st.name}</KV>
          <KV label="Stage owner">{order.status === "Closed" ? "Admin (after-sales)" : st.department}</KV>
          <KV label="Assignee">{userName(users, order.assigneeId)}</KV>
          <KV label="Created">{fmtDate(order.createdAt)}</KV>
          <KV label="Entered this stage">{fmtDate(order.stageEnteredAt)}</KV>
          <KV label="Target date">{fmtDate(order.targetDate)}</KV>
        </dl>
      </Panel>
      <div className="flex flex-col gap-5">
        <Panel title="Upcoming tasks">
          {open.length === 0 ? <p className="text-sm text-muted">No open tasks.</p> : (
            <ul className="divide-y divide-line" data-testid="order-tasks">
              {open.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="min-w-0"><span className="font-medium">{t.title}</span><br /><span className="text-muted">{t.department} · {userName(users, t.assigneeId)} · due {fmtDate(t.dueDate)}</span></span>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Blockers">
          {order.blockers.length === 0 ? <p className="text-sm text-muted">Nothing is blocking this order.</p> : (
            <ul className="flex flex-col gap-2">
              {order.blockers.map((b, i) => (
                <li key={i} className="flex items-start justify-between gap-2 rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">
                  <span>{b}</span>
                  {canEditRecord(user.role, "blockers") && (
                    <button className="touch -my-2 shrink-0 font-medium underline" onClick={() => updateRecord(order.id, "blockers", (o) => ({ ...o, blockers: o.blockers.filter((_, j) => j !== i) }), `Resolved blocker: ${b}`)}>Resolve</button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canEditRecord(user.role, "blockers") && (
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!blocker.trim()) return; updateRecord(order.id, "blockers", (o) => ({ ...o, blockers: [...o.blockers, blocker.trim()] }), `Added blocker: ${blocker.trim()}`); setBlocker(""); }}>
              <label htmlFor="blk" className="sr-only">New blocker</label>
              <Input id="blk" value={blocker} onChange={(e) => setBlocker(e.target.value)} placeholder="Add a blocker" />
              <Button variant="secondary" type="submit">Add</Button>
            </form>
          )}
        </Panel>
        <Panel title="Documents">
          {docs.length === 0 ? <p className="text-sm text-muted">The checklist opens at Work Order Creation.</p> : (
            <p className="text-sm"><span className="tnum font-semibold">{verified} of {docs.length}</span> documents verified. See the Documentation tab for the full checklist.</p>
          )}
        </Panel>
      </div>
      <CommentsPanel order={order} className="lg:col-span-2" />
    </div>
  );
}

export function CustomerTab({ order }: { order: Order }) {
  const c = useStore((s) => s.customers.find((x) => x.id === order.customerId));
  if (!c) return <EmptyState title="No customer record" />;
  return (
    <Panel title="Customer">
      <dl className="divide-y divide-line">
        <KV label="Name">{c.name}</KV><KV label="Contact person">{c.contact}</KV><KV label="Phone">{c.phone}</KV>
        <KV label="Email">{c.email}</KV><KV label="City">{c.city}</KV><KV label="Customer type">{c.type}</KV>
      </dl>
    </Panel>
  );
}

export function TechnicalTab({ order }: { order: Order }) {
  const { survey: s, feasibility: f } = order;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Site survey" action={<StatusBadge status={s.status} />}>
        {s.status === "Not started" ? <p className="text-sm text-muted">The survey starts at stage 3.</p> : (
          <>
            <dl className="divide-y divide-line">
              <KV label="Roof area">{s.roofArea} m²</KV><KV label="Roof type">{s.roofType || "Not recorded"}</KV>
              <KV label="Shading">{s.shadingPct}%</KV><KV label="Tilt and azimuth">{s.tilt}° / {s.azimuth}°</KV>
              <KV label="Report">{s.reportName || "Not uploaded"}</KV><KV label="Photos">{s.photos.length ? s.photos.join(", ") : "None yet"}</KV>
            </dl>
            <div className="mt-3"><Checklist items={s.checklist} /></div>
          </>
        )}
        <div className="mt-3"><Open href={`/technical/survey?order=${order.id}`} label="Open site survey" /></div>
      </Panel>
      <Panel title="Feasibility" action={<StatusBadge status={f.verdict} />}>
        {f.status === "Not started" ? <p className="text-sm text-muted">Feasibility starts after the survey.</p> : (
          <dl className="divide-y divide-line">
            <KV label="Structure OK">{f.structuralOk ? "Yes" : "Not confirmed"}</KV><KV label="Load OK">{f.loadOk ? "Yes" : "Not confirmed"}</KV>
            <KV label="Notes">{f.notes || "None"}</KV>
          </dl>
        )}
        <div className="mt-3"><Open href={`/technical/feasibility?order=${order.id}`} label="Open feasibility" /></div>
      </Panel>
    </div>
  );
}

export function ProposalTab({ order, hideLink }: { order: Order; hideLink?: boolean }) {
  const p = order.proposal;
  return (
    <Panel title="Techno-commercial proposal" action={<StatusBadge status={p.status} />}>
      {p.status === "Not started" ? <EmptyState title="No proposal yet" body="The proposal is drafted at System Design and Proposal (stage 5)." /> : (
        <dl className="divide-y divide-line">
          <KV label="System size">{fmtKw(p.systemKw)}</KV><KV label="Panels">{p.panels} nos</KV><KV label="Inverter">{p.inverter || "Not chosen"}</KV>
          <KV label="Estimated yield">{p.estimatedYield.toLocaleString("en-IN")} kWh per year</KV><KV label="Price">{fmtMoney(p.price)}</KV>
          <KV label="Payback">{p.paybackYears} years</KV><KV label="Subsidy (internal estimate)">{fmtMoney(p.subsidyAmount)}</KV>
          <KV label="Customer remarks">{p.customerRemarks || "None"}</KV>
        </dl>
      )}
      {!hideLink && <div className="mt-3"><Open href={`/sales/proposals?order=${order.id}`} label="Open proposal review" /></div>}
    </Panel>
  );
}

export function DocumentationTab({ order }: { order: Order }) {
  const allDocs = useStore((s) => s.documents);
  const docs = React.useMemo(() => allDocs.filter((d) => d.orderId === order.id), [allDocs, order.id]);
  if (!docs.length) return <EmptyState title="Document checklist not open yet" body="It opens when the work order is created (stage 7)." />;
  return (
    <div className="flex flex-col gap-3">
      <TableWrap label="Documents">
        <thead><tr><Th>Document</Th><Th>Status</Th><Th>File</Th><Th>Reason if rejected</Th></tr></thead>
        <tbody>{docs.map((d) => (
          <tr key={d.id}><Td className="font-medium">{d.name}</Td><Td><StatusBadge status={d.status} /></Td><Td>{d.fileName || "Not uploaded"}</Td><Td className="text-muted">{d.rejectReason || "None"}</Td></tr>
        ))}</tbody>
      </TableWrap>
      <Open href={`/admin/documents?order=${order.id}`} label="Open document checklist" />
    </div>
  );
}

export function ProcurementTab({ order }: { order: Order }) {
  const p = order.procurement;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Procurement" action={<StatusBadge status={p.status} />}>
        <dl className="divide-y divide-line">
          <KV label="Supplier">{p.supplier || "Not chosen"}</KV><KV label="PO reference">{p.poRef || "Not issued"}</KV><KV label="Expected delivery">{fmtDate(p.expectedDelivery)}</KV>
        </dl>
        <div className="mt-3"><Open href={`/execution/procurement?order=${order.id}`} label="Open procurement" /></div>
      </Panel>
      <Panel title="Material requirement">
        {p.materials.length === 0 ? <p className="text-sm text-muted">Material list is prepared after the proposal is approved.</p> : (
          <ul className="divide-y divide-line text-sm">{p.materials.map((m) => <li key={m.id} className="flex justify-between py-2"><span>{m.item}</span><span className="tnum font-medium">{m.qty} {m.unit}</span></li>)}</ul>
        )}
      </Panel>
    </div>
  );
}

export function InstallationTab({ order }: { order: Order }) {
  const i = order.installation;
  return (
    <Panel title="Installation" action={<StatusBadge status={i.status} />}>
      <dl className="divide-y divide-line">
        <KV label="Team">{i.team || "Not assigned"}</KV><KV label="Dates">{i.startDate ? `${fmtDate(i.startDate)} to ${fmtDate(i.endDate)}` : "Not scheduled"}</KV>
        <KV label="Progress"><span className="tnum">{i.progress}%</span></KV><KV label="Photos">{i.photos.length ? i.photos.join(", ") : "None yet"}</KV>
      </dl>
      <div className="mt-3"><Checklist items={i.checklist} /></div>
      <div className="mt-3"><Open href={`/execution/installation?order=${order.id}`} label="Open installation" /></div>
    </Panel>
  );
}

export function InspectionTab({ order }: { order: Order }) {
  const { materialInspection: m, quality: q, commissioning: c } = order;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Panel title="Material inspection" action={<StatusBadge status={m.status} />}><Checklist items={m.checklist} /></Panel>
      <Panel title="Quality control" action={<StatusBadge status={q.status} />}><Checklist items={q.checklist} />{q.reworkNotes && <p className="mt-2 text-sm">Rework: {q.reworkNotes}</p>}</Panel>
      <Panel title="Commissioning" action={<StatusBadge status={c.status} />}>
        <Checklist items={c.checklist} />
        <p className="mt-3 flex items-center gap-2 text-sm">Meter and grid: <StatusBadge status={c.meterStatus} /></p>
        <div className="mt-3"><Open href={`/technical/commissioning?order=${order.id}`} label="Open commissioning" /></div>
      </Panel>
    </div>
  );
}

export function HandoverTab({ order }: { order: Order }) {
  const h = order.handover;
  return (
    <Panel title="Handover" action={<StatusBadge status={h.status} />}>
      <Checklist items={h.checklist} />
      <div className="mt-3"><Open href={`/admin/handover?order=${order.id}`} label="Open handover" /></div>
    </Panel>
  );
}

export function HistoryTab({ order }: { order: Order }) {
  const activity = useStore((s) => s.activity);
  const entries = React.useMemo(() => activity.filter((a) => a.orderId === order.id), [activity, order.id]);
  return <Panel title={`Activity history (${entries.length})`}><Timeline entries={entries} /></Panel>;
}
