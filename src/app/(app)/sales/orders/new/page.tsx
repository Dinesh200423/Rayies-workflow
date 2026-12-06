"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, type EnquiryInput } from "@/store/useStore";
import { PageHeader, Panel, KV } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { EMPTY_FORM, OrderFields, validateForm } from "@/components/sales/OrderForm";

function NewOrder() {
  const params = useSearchParams();
  const router = useRouter();
  const orders = useStore((s) => s.orders);
  const customers = useStore((s) => s.customers);
  const createOrder = useStore((s) => s.createOrder);
  const enquiries = React.useMemo(() => orders.filter((o) => o.stage === 1 && o.status === "Active"), [orders]);
  const [from, setFrom] = React.useState(params.get("enquiry") ?? "");
  const [form, setForm] = React.useState<EnquiryInput>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<ReturnType<typeof validateForm>>({});
  const [busy, setBusy] = React.useState<"draft" | "submit" | null>(null);

  React.useEffect(() => {
    const o = orders.find((x) => x.id === from);
    if (!o) { setForm(EMPTY_FORM); setErrors({}); return; }
    const c = customers.find((x) => x.id === o.customerId);
    setForm({ customerName: o.customerName, contact: c?.contact ?? "", phone: c?.phone ?? "", email: c?.email ?? "", city: o.city, site: o.site, siteType: o.siteType, capacityKw: o.capacityKw, priority: o.priority, notes: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);

  const go = (submit: boolean) => {
    const errs = validateForm(form);
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error("Fix the highlighted fields and try again."); return; }
    setBusy(submit ? "submit" : "draft");
    const r = createOrder({ ...form, fromEnquiryId: from || undefined, submit });
    setBusy(null);
    if (!r.ok) { toast.error(r.error); return; }
    toast.success(r.message ?? "Order created");
    router.push(`/orders/detail?id=${r.orderId}`);
  };

  return (
    <>
      <PageHeader title="New order" subtitle="Turn an enquiry into an order, or start a new one. Submitting hands the order to Technical for the site survey." />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Panel title="Order details">
          <Field label="Start from" htmlFor="from-enquiry" className="mb-5 max-w-md" hint={enquiries.length ? undefined : "There are no open enquiries. Fill in the form to start a new order."}>
            <Select id="from-enquiry" value={from} onChange={(e) => setFrom(e.target.value)}>
              <option value="">A new customer</option>
              {enquiries.map((o) => <option key={o.id} value={o.id}>Enquiry {o.id} · {o.customerName}</option>)}
            </Select>
          </Field>
          <form noValidate onSubmit={(e) => { e.preventDefault(); go(true); }}>
            <OrderFields value={form} onChange={setForm} errors={errors} idPrefix="ord" />
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" loading={busy === "draft"} onClick={() => go(false)}>Save as draft</Button>
              <Button type="submit" loading={busy === "submit"}>Create and submit to Technical</Button>
            </div>
          </form>
        </Panel>
        <Panel title="What happens next">
          <dl className="divide-y divide-line">
            <KV label="Hands over to">Technical</KV>
            <KV label="Task created">Carry out the site survey</KV>
            <KV label="Notified">Technical team</KV>
          </dl>
          <p className="mt-3 text-sm text-muted">A draft stays with Sales at Order Creation. You can submit it from the order page later.</p>
          <Link href="/orders" className="touch mt-2 inline-flex items-center text-sm font-medium text-signal underline">See all orders</Link>
        </Panel>
      </div>
    </>
  );
}
export default function Page() { return <React.Suspense fallback={null}><NewOrder /></React.Suspense>; }
