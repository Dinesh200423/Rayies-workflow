"use client";
import * as React from "react";
import type { Priority, SiteType } from "@/lib/types";
import type { EnquiryInput } from "@/store/useStore";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

export const EMPTY_FORM: EnquiryInput = {
  customerName: "", contact: "", phone: "", email: "", city: "", site: "", siteType: "Residential", capacityKw: 5, priority: "Medium", notes: "",
};

export function validateForm(f: EnquiryInput): Partial<Record<keyof EnquiryInput, string>> {
  const e: Partial<Record<keyof EnquiryInput, string>> = {};
  if (f.customerName.trim().length < 2) e.customerName = "Enter the customer or company name.";
  if (f.contact.trim().length < 2) e.contact = "Enter a contact person.";
  if (!/^[+\d][\d\s-]{7,}$/.test(f.phone.trim())) e.phone = "Enter a phone number with at least 8 digits.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (f.city.trim().length < 2) e.city = "Enter the city.";
  if (f.site.trim().length < 3) e.site = "Enter the site address.";
  if (!(f.capacityKw > 0 && f.capacityKw <= 1000)) e.capacityKw = "Enter a capacity between 1 and 1000 kW.";
  return e;
}

export function OrderFields({ value, onChange, errors, idPrefix, disabled }: {
  value: EnquiryInput; onChange: (v: EnquiryInput) => void; errors: Partial<Record<keyof EnquiryInput, string>>; idPrefix: string; disabled?: boolean;
}) {
  const set = <K extends keyof EnquiryInput>(k: K, v: EnquiryInput[K]) => onChange({ ...value, [k]: v });
  const id = (k: string) => `${idPrefix}-${k}`;
  const txt = (k: keyof EnquiryInput, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, span = false) => (
    <Field label={label} htmlFor={id(k)} error={errors[k]} className={span ? "sm:col-span-2" : undefined}>
      <Input id={id(k)} value={String(value[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} aria-invalid={!!errors[k]} disabled={disabled} {...props} />
    </Field>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {txt("customerName", "Customer or company")}
      {txt("contact", "Contact person")}
      {txt("phone", "Phone", { type: "tel", autoComplete: "off" })}
      {txt("email", "Email", { type: "email", autoComplete: "off" })}
      {txt("city", "City")}
      {txt("site", "Site address")}
      <Field label="Site type" htmlFor={id("siteType")}>
        <Select id={id("siteType")} value={value.siteType} onChange={(e) => set("siteType", e.target.value as SiteType)} disabled={disabled}>
          <option>Residential</option><option>Commercial</option><option>Industrial</option>
        </Select>
      </Field>
      <Field label="Requested capacity (kW)" htmlFor={id("capacityKw")} error={errors.capacityKw}>
        <Input id={id("capacityKw")} type="number" min={1} max={1000} step="0.5" value={value.capacityKw} onChange={(e) => set("capacityKw", Number(e.target.value))} aria-invalid={!!errors.capacityKw} disabled={disabled} />
      </Field>
      <Field label="Priority" htmlFor={id("priority")}>
        <Select id={id("priority")} value={value.priority} onChange={(e) => set("priority", e.target.value as Priority)} disabled={disabled}>
          <option>Low</option><option>Medium</option><option>High</option><option>Urgent</option>
        </Select>
      </Field>
      <Field label="Notes" htmlFor={id("notes")} className="sm:col-span-2">
        <Textarea id={id("notes")} value={value.notes ?? ""} onChange={(e) => set("notes", e.target.value)} placeholder="Anything the survey team should know" disabled={disabled} />
      </Field>
    </div>
  );
}
