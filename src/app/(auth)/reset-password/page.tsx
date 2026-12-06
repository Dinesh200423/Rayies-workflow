"use client";
import * as React from "react";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { usePageTitle } from "@/store/hooks";

export default function ResetPage() {
  usePageTitle("Set a new password", BRAND.name);
  const [pw, setPw] = React.useState("");
  const [pw2, setPw2] = React.useState("");
  const [error, setError] = React.useState("");
  const [done, setDone] = React.useState(false);
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Set a new password</h1>
      <p className="mt-2 text-muted">Mock screen. Nothing is saved.</p>
      {done ? (
        <div className="mt-8 flex flex-col gap-4">
          <p role="status" className="rounded-md bg-ok-soft p-3 text-sm font-medium text-ok">Password updated. This is a prototype, so the sample password stays demo1234.</p>
          <Link href="/login" className="touch inline-flex items-center justify-center rounded-md bg-signal px-4 text-sm font-medium text-white hover:bg-signal-dark">Back to sign in</Link>
        </div>
      ) : (
        <form className="mt-8 flex flex-col gap-4" noValidate onSubmit={(e) => {
          e.preventDefault();
          if (pw.length < 8) return setError("Use at least 8 characters.");
          if (pw !== pw2) return setError("The two passwords do not match.");
          setError(""); setDone(true);
        }}>
          <Field label="New password" htmlFor="np" hint="At least 8 characters"><Input id="np" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!error} /></Field>
          <Field label="Confirm new password" htmlFor="np2" error={error}><Input id="np2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} aria-invalid={!!error} /></Field>
          <Button type="submit">Update password</Button>
        </form>
      )}
    </div>
  );
}
