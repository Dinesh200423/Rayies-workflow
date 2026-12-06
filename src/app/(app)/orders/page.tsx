"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { PageHeader, TableWrap, Td, Th } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { DEPARTMENTS, STAGES } from "@/workflow/config";
import { fmtDate, fmtKw } from "@/lib/format";
import { ownerDept, userName } from "@/lib/selectors";
import type { Order, OrderStatus, Priority } from "@/lib/types";

type SortKey = "id" | "customerName" | "capacityKw" | "stage" | "priority" | "createdAt" | "targetDate" | "status";
const PRIORITY_RANK: Record<Priority, number> = { Low: 0, Medium: 1, High: 2, Urgent: 3 };
const PAGE = 10;

function SortTh({ k, sort, onSort, children }: { k: SortKey; sort: { key: SortKey; dir: "asc" | "desc" }; onSort: (k: SortKey) => void; children: string }) {
  const active = sort.key === k;
  return (
    <Th aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button className="inline-flex min-h-8 items-center gap-1 font-semibold hover:text-text" onClick={() => onSort(k)}>
        {children}
        {active ? (sort.dir === "asc" ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />) : <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />}
      </button>
    </Th>
  );
}

export default function OrdersPage() {
  const user = useCurrentUser();
  const orders = useStore((s) => s.orders);
  const users = useStore((s) => s.users);
  const [q, setQ] = React.useState("");
  const [dept, setDept] = React.useState("");
  const [stage, setStage] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [priority, setPriority] = React.useState("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [sort, setSort] = React.useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "id", dir: "desc" });
  const [page, setPage] = React.useState(1);

  const visible = React.useMemo(() => (user.role === "product_execution" ? orders.filter((o) => o.peAvailable) : orders), [orders, user.role]);
  const rows = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    const f = visible.filter((o) =>
      (!term || `${o.id} ${o.customerName} ${o.city} ${o.site}`.toLowerCase().includes(term)) &&
      (!dept || ownerDept(o) === dept) && (!stage || o.stage === Number(stage)) && (!status || o.status === status) &&
      (!priority || o.priority === priority) && (!from || o.createdAt >= from) && (!to || o.createdAt <= to));
    const val = (o: Order) => (sort.key === "priority" ? PRIORITY_RANK[o.priority] : o[sort.key]);
    return [...f].sort((a, b) => {
      const x = val(a), y = val(b);
      const c = x < y ? -1 : x > y ? 1 : 0;
      return sort.dir === "asc" ? c : -c;
    });
  }, [visible, q, dept, stage, status, priority, from, to, sort]);

  const pages = Math.ceil(rows.length / PAGE);
  const cur = Math.min(page, Math.max(1, pages));
  const slice = rows.slice((cur - 1) * PAGE, cur * PAGE);
  const filtered = !!(q || dept || stage || status || priority || from || to);
  const clear = () => { setQ(""); setDept(""); setStage(""); setStatus(""); setPriority(""); setFrom(""); setTo(""); setPage(1); };
  const set = (fn: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { fn(e.target.value); setPage(1); };
  const toggle = (key: SortKey) => { setPage(1); setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" })); };
  return (
    <>
      <PageHeader title="Orders" subtitle={user.role === "product_execution" ? "Orders that are open to Product Execution." : "Every customer order, in one list. Open one to see its 18-stage progress and history."} />
      <form className="mb-4 grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4" role="search" aria-label="Filter orders" onSubmit={(e) => e.preventDefault()}>
        <Field label="Search" htmlFor="f-q" className="lg:col-span-2"><Input id="f-q" value={q} onChange={set(setQ)} placeholder="Order ID, customer, city" /></Field>
        <Field label="Department" htmlFor="f-dept">
          <Select id="f-dept" value={dept} onChange={set(setDept)}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}<option>After-sales</option></Select>
        </Field>
        <Field label="Stage" htmlFor="f-stage">
          <Select id="f-stage" value={stage} onChange={set(setStage)}><option value="">All stages</option>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.id}. {s.name}</option>)}</Select>
        </Field>
        <Field label="Status" htmlFor="f-status">
          <Select id="f-status" value={status} onChange={set(setStatus)}><option value="">All statuses</option>{(["Active", "Revision Required", "Rejected", "On Hold", "Closed", "Cancelled"] as OrderStatus[]).map((s) => <option key={s}>{s}</option>)}</Select>
        </Field>
        <Field label="Priority" htmlFor="f-pri">
          <Select id="f-pri" value={priority} onChange={set(setPriority)}><option value="">All priorities</option>{["Low", "Medium", "High", "Urgent"].map((s) => <option key={s}>{s}</option>)}</Select>
        </Field>
        <Field label="Created from" htmlFor="f-from"><Input id="f-from" type="date" value={from} onChange={set(setFrom)} /></Field>
        <Field label="Created to" htmlFor="f-to"><Input id="f-to" type="date" value={to} onChange={set(setTo)} /></Field>
        {filtered && <div className="flex items-end"><Button variant="ghost" onClick={clear}>Clear filters</Button></div>}
      </form>

      {rows.length === 0 ? (
        <EmptyState title="No orders match these filters" body="Try a wider date range or clear a filter." action={filtered ? <Button variant="secondary" onClick={clear}>Clear filters</Button> : undefined} />
      ) : (
        <>
          <TableWrap label="Orders">
            <caption className="sr-only">Orders, sortable by column heading</caption>
            <thead>
              <tr>
                <SortTh sort={sort} onSort={toggle} k="id">Order ID</SortTh><SortTh sort={sort} onSort={toggle} k="customerName">Customer</SortTh><Th>Site</Th><SortTh sort={sort} onSort={toggle} k="capacityKw">Capacity</SortTh>
                <SortTh sort={sort} onSort={toggle} k="stage">Stage</SortTh><Th>Department</Th><Th>Assignee</Th><SortTh sort={sort} onSort={toggle} k="priority">Priority</SortTh>
                <SortTh sort={sort} onSort={toggle} k="createdAt">Created</SortTh><SortTh sort={sort} onSort={toggle} k="targetDate">Target</SortTh><SortTh sort={sort} onSort={toggle} k="status">Status</SortTh><Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {slice.map((o) => (
                <tr key={o.id} className="hover:bg-paper" data-testid="order-row">
                  <Td className="whitespace-nowrap font-medium"><Link href={`/orders/detail?id=${o.id}`} className="text-signal underline underline-offset-2">{o.id}</Link></Td>
                  <Td className="min-w-44">{o.customerName}</Td>
                  <Td className="whitespace-nowrap text-muted">{o.city}</Td>
                  <Td className="tnum whitespace-nowrap">{fmtKw(o.capacityKw)}</Td>
                  <Td className="min-w-48">{o.stage}. {STAGES[o.stage - 1].name}</Td>
                  <Td className="whitespace-nowrap">{ownerDept(o)}</Td>
                  <Td className="whitespace-nowrap">{userName(users, o.assigneeId)}</Td>
                  <Td><StatusBadge status={o.priority} /></Td>
                  <Td className="whitespace-nowrap">{fmtDate(o.createdAt)}</Td>
                  <Td className="whitespace-nowrap">{fmtDate(o.targetDate)}</Td>
                  <Td><StatusBadge status={o.status} /></Td>
                  <Td className="whitespace-nowrap">
                    <Link className="touch inline-flex items-center px-2 text-sm font-medium text-signal underline" href={`/orders/detail?id=${o.id}`} aria-label={`Open ${o.id}`}>Open</Link>
                    <Link className="touch inline-flex items-center px-2 text-sm font-medium text-signal underline" href={`/orders/detail?id=${o.id}&tab=history`} aria-label={`History of ${o.id}`}>History</Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={cur} pages={pages} total={rows.length} size={PAGE} onPage={setPage} />
        </>
      )}
    </>
  );
}
