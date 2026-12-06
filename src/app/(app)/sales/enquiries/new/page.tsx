"use client";
import * as React from "react";
import Link from "next/link";
import { useStore, type EnquiryInput } from "@/store/useStore";
import { PageHeader, Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { EMPTY_FORM, OrderFields, validateForm } from "@/components/sales/OrderForm";

export default function NewEnquiry() {
  const createEnquiry = useStore((s) => s.createEnquiry);
  const [form, setForm] = React.useState<EnquiryInput>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<ReturnType<typeof validateForm>>({});
  const [done, setDone] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateForm(form);
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error("Fix the highlighted fields and try again."); return; }
    setBusy(true);
    const r = createEnquiry(form);
    setBusy(false);
    if (!r.ok) { toast.error(r.error); return; }
    toast.success(r.message ?? "Enquiry created");
    setDone(r.orderId!);
    setForm(EMPTY_FORM);
  };

  return (
    <>
      <PageHeader title="New enquiry" subtitle="Record a customer enquiry. It gets an order ID straight away and waits at Customer Enquiry until you turn it into an order." />
      {done && (
        <p role="status" data-testid="enquiry-done" className="mb-4 flex flex-wrap items-center gap-3 rounded-md bg-ok-soft px-4 py-3 text-sm font-medium text-ok">
          Enquiry {done} was created.
          <Link className="touch inline-flex items-center underline" href={`/sales/orders/new?enquiry=${done}`}>Create the order</Link>
          <Link className="touch inline-flex items-center underline" href={`/orders/detail?id=${done}`}>Open it</Link>
        </p>
      )}
      <form onSubmit={submit} noValidate>
        <Panel title="Customer and site">
          <OrderFields value={form} onChange={setForm} errors={errors} idPrefix="enq" />
          <div className="mt-6 flex justify-end"><Button type="submit" loading={busy}>Create enquiry</Button></div>
        </Panel>
      </form>
    </>
  );
}
