"use client";
import * as React from "react";
import type { DocumentItem, Order } from "@/lib/types";
import { useStore } from "@/store/useStore";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { KV, Panel, Td, Th } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { ReadOnlyNote, useEditable } from "@/components/records/shared";
import { stageGate } from "@/workflow/gates";
import { fmtDate } from "@/lib/format";

const filter = (o: Order) => o.stage >= 7 && o.stage <= 9;

function DocsPanel({ order }: { order: Order }) {
  const allDocs = useStore((s) => s.documents);
  const setDocument = useStore((s) => s.setDocument);
  const docs = React.useMemo(() => allDocs.filter((d) => d.orderId === order.id), [allDocs, order.id]);
  const { editable, reason } = useEditable(order, "documents", [7, 8, 9]);
  const [rejecting, setRejecting] = React.useState<DocumentItem | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const verified = docs.filter((d) => d.status === "Verified").length;
  const gate = stageGate(order, allDocs);

  const act = (r: ReturnType<typeof setDocument>, ok: string) => { if (r.ok) toast.success(ok); else toast.error(r.error); };
  const verifyAll = () => {
    const results = docs.filter((x) => x.status === "Uploaded").map((d) => ({ d, r: setDocument(order.id, d.id, { status: "Verified", rejectReason: "" }, `Verified ${d.name}`) }));
    const failed = results.filter((x) => !x.r.ok);
    if (failed.length) toast.error(`${failed.length} document(s) could not be verified: ${failed.map((x) => x.d.name).join(", ")}.`);
    else toast.success(`${results.length} document(s) verified.`);
  };

  return (
    <Panel
      title={`Document checklist (${verified} of ${docs.length} verified)`}
      action={editable && docs.some((d) => d.status === "Uploaded") ? <Button variant="secondary" size="sm" onClick={verifyAll}>Verify all uploaded</Button> : undefined}
      bodyClass="p-0"
    >
      <div className="p-5 pb-0"><ReadOnlyNote reason={reason} />{gate && order.stage === 8 && <p className="mb-4 rounded-md bg-warn-soft px-3 py-2 text-sm text-warn" data-testid="doc-gate">Stage 8 cannot be completed yet: {gate}</p>}</div>
      {docs.length === 0 ? <div className="p-5"><EmptyState title="No documents yet" body="The checklist is created when the work order is made." /></div> : (
        <div className="scroll-x">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <caption className="sr-only">Documents for {order.id}</caption>
            <thead><tr><Th>Document</Th><Th>Status</Th><Th>File</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} data-testid="doc-row" data-status={d.status}>
                  <Td className="font-medium">{d.name}{d.required && <span className="ml-1 text-xs text-muted">(required)</span>}
                    {d.status === "Rejected" && <p className="mt-1 text-xs font-normal text-bad">Rejected: {d.rejectReason}</p>}</Td>
                  <Td><StatusBadge status={d.status} /></Td>
                  <Td className="max-w-48 truncate">{d.fileName || <span className="text-muted">Not uploaded</span>}</Td>
                  <Td>
                    {editable ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="touch relative inline-flex cursor-pointer items-center rounded-md border border-line-strong px-3 text-sm font-medium hover:bg-paper focus-within:outline focus-within:outline-2 focus-within:outline-signal">
                          {d.fileName ? "Replace file" : "Upload file"}
                          <input type="file" className="sr-only" aria-label={`Upload ${d.name}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) act(setDocument(order.id, d.id, { status: "Uploaded", fileName: f.name, rejectReason: "" }, `Uploaded ${f.name} for ${d.name}`), `${f.name} uploaded`); e.target.value = ""; }} />
                        </label>
                        {d.status === "Uploaded" && <Button size="sm" variant="secondary" onClick={() => act(setDocument(order.id, d.id, { status: "Verified", rejectReason: "" }, `Verified ${d.name}`), `${d.name} verified`)} aria-label={`Verify ${d.name}`}>Verify</Button>}
                        {d.status === "Uploaded" && <Button size="sm" variant="secondary" className="text-bad" onClick={() => { setErr(null); setRejecting(d); }} aria-label={`Reject ${d.name}`}>Reject</Button>}
                        {d.status === "Verified" && <Button size="sm" variant="ghost" onClick={() => act(setDocument(order.id, d.id, { status: "Uploaded" }, `Reopened ${d.name} for verification`), `${d.name} reopened`)} aria-label={`Reopen ${d.name}`}>Reopen</Button>}
                      </div>
                    ) : <span className="text-muted">View only</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)} title={`Reject ${rejecting?.name ?? "document"}?`}
        description="The uploader sees this reason and must upload the document again." confirmLabel="Reject document" danger inputLabel="Reason" inputRequired inputPlaceholder="What is wrong with it?" error={err}
        onConfirm={(text) => {
          if (!rejecting) return;
          const r = setDocument(order.id, rejecting.id, { status: "Rejected", rejectReason: text }, `Rejected ${rejecting.name}`);
          if (!r.ok) { setErr(r.error); return; }
          toast.success(`${rejecting.name} rejected`); setRejecting(null);
        }}
      />
    </Panel>
  );
}

function WorkOrder({ order }: { order: Order }) {
  const mats = order.procurement.materials;
  return (
    <Panel title="Work order" bodyClass="p-5">
      <dl className="grid gap-x-6 sm:grid-cols-2">
        <KV label="Work order no.">{`WO-${order.id.slice(-3)}`}</KV><KV label="Customer">{order.customerName}</KV>
        <KV label="Site">{order.site}, {order.city}</KV><KV label="System">{order.capacityKw} kW {order.siteType.toLowerCase()}</KV>
        <KV label="Materials planned">{mats.length ? `${mats.length} line items` : "Not planned yet"}</KV><KV label="Target date">{fmtDate(order.targetDate)}</KV>
      </dl>
    </Panel>
  );
}

export default function DocumentsPage() {
  return (
    <OrderWorkspace title="Documents" subtitle="Create the work order, collect the customer's documents, upload them and verify each one. Stage 8 can only be completed when every required document is verified."
      filter={filter} emptyTitle="No orders in documentation" emptyBody="Orders appear here after the customer approves the proposal." completeLabel="Complete this stage">
      {(o) => (<><WorkOrder order={o} /><DocsPanel order={o} /></>)}
    </OrderWorkspace>
  );
}
