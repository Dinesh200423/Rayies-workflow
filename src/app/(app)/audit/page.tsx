"use client";
import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useStore } from "@/store/useStore";
import { PageHeader, TableWrap, Td, Th } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { fmtDateTime } from "@/lib/format";
import { ROLE_LABEL } from "@/workflow/config";

const KIND_LABEL: Record<string, string> = {
  stage: "Stage completed", override: "Override", reject: "Rejected", request_revision: "Sent back", comment: "Comment", task: "Task update", reassign: "Reassigned",
  user: "User change", customer: "Customer", record: "Record saved", document: "Document", documents: "Document", create: "Order created",
};
const SIZE = 15;

export default function AuditPage() {
  const activity = useStore((s) => s.activity);
  const [q, setQ] = React.useState("");
  const [kind, setKind] = React.useState("all");
  const [who, setWho] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const kinds = React.useMemo(() => Array.from(new Set(activity.map((a) => a.kind))).sort(), [activity]);
  const actors = React.useMemo(() => Array.from(new Map(activity.map((a) => [a.actorId, a.actorName])).entries()).sort((a, b) => a[1].localeCompare(b[1])), [activity]);
  const shown = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return activity.filter((a) => (kind === "all" || a.kind === kind) && (who === "all" || a.actorId === who) && (!term || `${a.text} ${a.orderId ?? ""} ${a.remarks ?? ""} ${a.actorName}`.toLowerCase().includes(term)))
      .sort((x, y) => y.at.localeCompare(x.at));
  }, [activity, q, kind, who]);
  React.useEffect(() => setPage(1), [q, kind, who]);
  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const rows = shown.slice((page - 1) * SIZE, page * SIZE);
  return (
    <>
      <PageHeader title="Audit log" subtitle="A permanent record of who did what and when. Overrides and the reasons given for them are marked." />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Search" htmlFor="a-q" className="min-w-52 flex-1"><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input id="a-q" className="pl-9" placeholder="Action, order or person" value={q} onChange={(e) => setQ(e.target.value)} /></div></Field>
        <Field label="Type" htmlFor="a-kind"><Select id="a-kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">All types</option>{kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k] ?? k}</option>)}</Select></Field>
        <Field label="Person" htmlFor="a-who"><Select id="a-who" value={who} onChange={(e) => setWho(e.target.value)}><option value="all">Everyone</option>{actors.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</Select></Field>
      </div>
      <p className="mb-3 text-sm text-muted" aria-live="polite" data-testid="audit-count">{shown.length} {shown.length === 1 ? "entry" : "entries"}</p>
      {rows.length === 0 ? <EmptyState title="No entries match" body="Clear the search or the filters to see more." /> : (
        <>
          <TableWrap label="Audit log">
            <thead><tr><Th>When</Th><Th>Who</Th><Th>What happened</Th><Th>Order</Th><Th>Type</Th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} data-testid="audit-row">
                  <Td className="whitespace-nowrap">{fmtDateTime(a.at)}</Td>
                  <Td><span className="font-medium">{a.actorName}</span><span className="block text-xs text-muted">{ROLE_LABEL[a.actorRole]}</span></Td>
                  <Td className="min-w-64">{a.text}{a.remarks && <span className="mt-1 block rounded-md bg-paper px-2 py-1 text-xs">{a.remarks}</span>}</Td>
                  <Td>{a.orderId ? <Link className="text-signal underline" href={`/orders/detail?id=${a.orderId}`}>{a.orderId}</Link> : <span className="text-muted">None</span>}</Td>
                  <Td><Badge tone={a.kind === "override" ? "sun" : "neutral"}>{KIND_LABEL[a.kind] ?? a.kind}</Badge></Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={page} pages={pages} total={shown.length} size={SIZE} onPage={setPage} />
        </>
      )}
    </>
  );
}
