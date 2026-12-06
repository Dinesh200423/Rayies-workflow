"use client";
import * as React from "react";
import Link from "next/link";
import { useStore } from "@/store/useStore";
import { PageHeader, TableWrap, Td, Th } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { toast } from "@/components/ui/toast";
import type { SiteType } from "@/lib/types";

const PAGE = 10;
export default function CustomersPage() {
  const customers = useStore((s) => s.customers);
  const orders = useStore((s) => s.orders);
  const addCustomer = useStore((s) => s.addCustomer);
  const [q, setQ] = React.useState("");
  const [type, setType] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState(false);
  const [f, setF] = React.useState({ name: "", contact: "", phone: "", email: "", city: "", type: "Residential" as SiteType });
  const [err, setErr] = React.useState<Record<string, string>>({});

  const rows = React.useMemo(() => customers.filter((c) => (!type || c.type === type) && `${c.name} ${c.contact} ${c.city}`.toLowerCase().includes(q.trim().toLowerCase())), [customers, q, type]);
  const pages = Math.ceil(rows.length / PAGE);
  const cur = Math.min(page, Math.max(1, pages));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (f.name.trim().length < 2) errs.name = "Enter the customer name.";
    if (f.contact.trim().length < 2) errs.contact = "Enter a contact person.";
    if (!/^[+\d][\d\s-]{7,}$/.test(f.phone.trim())) errs.phone = "Enter a phone number with at least 8 digits.";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) errs.email = "Enter a valid email address.";
    if (f.city.trim().length < 2) errs.city = "Enter the city.";
    setErr(errs);
    if (Object.keys(errs).length) return;
    const r = addCustomer(f);
    if (!r.ok) { setErr({ name: r.error }); return; }
    toast.success(r.message ?? "Customer added");
    setOpen(false);
    setF({ name: "", contact: "", phone: "", email: "", city: "", type: "Residential" });
  };

  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone Sales has quoted or installed for." actions={<Button onClick={() => setOpen(true)}>Add customer</Button>} />
      <div className="mb-4 grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-[1fr_220px]">
        <Field label="Search" htmlFor="c-q"><Input id="c-q" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Name, contact or city" /></Field>
        <Field label="Type" htmlFor="c-type"><Select id="c-type" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}><option value="">All types</option><option>Residential</option><option>Commercial</option><option>Industrial</option></Select></Field>
      </div>
      {rows.length === 0 ? <EmptyState title="No customers match" body="Try a different name or clear the type filter." /> : (
        <>
          <TableWrap label="Customers">
            <caption className="sr-only">Customers</caption>
            <thead><tr><Th>Customer</Th><Th>Contact</Th><Th>Phone</Th><Th>City</Th><Th>Type</Th><Th>Orders</Th></tr></thead>
            <tbody>
              {rows.slice((cur - 1) * PAGE, cur * PAGE).map((c) => {
                const mine = orders.filter((o) => o.customerId === c.id);
                return (
                  <tr key={c.id} data-testid="customer-row">
                    <Td className="font-medium">{c.name}</Td><Td>{c.contact}</Td><Td className="whitespace-nowrap">{c.phone}</Td><Td>{c.city}</Td><Td>{c.type}</Td>
                    <Td>{mine.length ? mine.map((o) => <Link key={o.id} className="mr-2 whitespace-nowrap text-signal underline" href={`/orders/detail?id=${o.id}`}>{o.id}</Link>) : <span className="text-muted">No orders yet</span>}</Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
          <Pagination page={cur} pages={pages} total={rows.length} size={PAGE} onPage={setPage} />
        </>
      )}
      <Modal open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setErr({}); setF({ name: "", contact: "", phone: "", email: "", city: "", type: "Residential" }); } }} title="Add customer" description="Add someone before they have an enquiry.">
        <form onSubmit={save} noValidate className="flex flex-col gap-4">
          <Field label="Customer or company" htmlFor="nc-name" error={err.name}><Input id="nc-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={!!err.name} /></Field>
          <Field label="Contact person" htmlFor="nc-contact" error={err.contact}><Input id="nc-contact" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} aria-invalid={!!err.contact} /></Field>
          <Field label="Phone" htmlFor="nc-phone" error={err.phone}><Input id="nc-phone" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} aria-invalid={!!err.phone} /></Field>
          <Field label="Email" htmlFor="nc-email" error={err.email}><Input id="nc-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={!!err.email} /></Field>
          <Field label="City" htmlFor="nc-city" error={err.city}><Input id="nc-city" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} aria-invalid={!!err.city} /></Field>
          <Field label="Type" htmlFor="nc-type"><Select id="nc-type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as SiteType })}><option>Residential</option><option>Commercial</option><option>Industrial</option></Select></Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Add customer</Button></div>
        </form>
      </Modal>
    </>
  );
}
