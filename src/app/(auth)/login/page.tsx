"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ROLES, ROLE_LABEL } from "@/workflow/config";
import { usePageTitle } from "@/store/hooks";

export default function LoginPage() {
  usePageTitle("Sign in", BRAND.name);
  const router = useRouter();
  const users = useStore((s) => s.users);
  const login = useStore((s) => s.login);
  const loginAsRole = useStore((s) => s.loginAsRole);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) { setError("Enter your email and password."); return; }
    const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || password !== "demo1234") { setError("The email or password is not right. In this prototype every password is demo1234."); return; }
    setBusy(true);
    const r = login(u.id);
    if (!r.ok) { router.push("/deactivated"); return; }
    router.push("/dashboard");
  };

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Sign in to {BRAND.name}</h1>
      <p className="mt-2 text-muted">Use a sample account, or pick a role below to start the demo.</p>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-4" noValidate>
        <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} /></Field>
        <Field label="Password" htmlFor="password" hint="Prototype password: demo1234"><Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} /></Field>
        {error && <p role="alert" className="rounded-md bg-bad-soft p-3 text-sm font-medium text-bad">{error}</p>}
        <Button type="submit" loading={busy}>Sign in</Button>
        <Link href="/forgot-password" className="touch inline-flex items-center text-sm font-medium text-signal underline">Forgot your password?</Link>
      </form>
      <div className="mt-8 border-t border-line pt-6">
        <p className="mb-3 text-sm font-medium">Continue the demo as</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ROLES.map((r) => (
            <Button key={r} variant="secondary" onClick={() => { loginAsRole(r); router.push("/dashboard"); }}>{ROLE_LABEL[r]}</Button>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">Sample accounts: {users.slice(0, 3).map((u) => u.email).join(", ")}. A deactivated account, {users.find((u) => !u.active)?.email}, shows the deactivated screen.</p>
      </div>
    </div>
  );
}
