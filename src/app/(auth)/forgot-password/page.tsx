"use client";
import * as React from "react";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { usePageTitle } from "@/store/hooks";

export default function ForgotPage() {
  usePageTitle("Forgot password", BRAND.name);
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Reset your password</h1>
      <p className="mt-2 text-muted">Enter your work email. In this prototype no email is sent.</p>
      {sent ? (
        <div className="mt-8 flex flex-col gap-4">
          <p role="status" className="rounded-md bg-ok-soft p-3 text-sm font-medium text-ok">Reset recorded for {email}. Nothing was sent. Continue to the reset screen to finish.</p>
          <Link href="/reset-password" className="touch inline-flex items-center justify-center rounded-md bg-signal px-4 text-sm font-medium text-white hover:bg-signal-dark">Open reset screen</Link>
        </div>
      ) : (
        <form className="mt-8 flex flex-col gap-4" noValidate onSubmit={(e) => { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email)) { setError("Enter a valid email address."); return; } setSent(true); }}>
          <Field label="Email" htmlFor="fp-email" error={error}><Input id="fp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} /></Field>
          <Button type="submit">Send reset link</Button>
          <Link href="/login" className="touch inline-flex items-center text-sm font-medium text-signal underline">Back to sign in</Link>
        </form>
      )}
    </div>
  );
}
