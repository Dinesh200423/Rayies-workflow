"use client";
import Link from "next/link";
import { UserX } from "lucide-react";
import { BRAND } from "@/config/brand";
import { usePageTitle } from "@/store/hooks";
import { useStore } from "@/store/useStore";

export default function Deactivated() {
  usePageTitle("Account deactivated", BRAND.name);
  const logout = useStore((s) => s.logout);
  return (
    <div role="alert" className="flex flex-col gap-4">
      <UserX className="size-9 text-warn" aria-hidden />
      <h1 className="font-display text-3xl font-semibold">This account is deactivated</h1>
      <p className="text-muted">Your access to {BRAND.name} was turned off. Ask a Super Admin to activate your account again.</p>
      <Link href="/login" onClick={() => logout()} className="touch inline-flex items-center justify-center rounded-md bg-signal px-4 text-sm font-medium text-white hover:bg-signal-dark">Back to sign in</Link>
    </div>
  );
}
