"use client";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useCurrentUser } from "@/store/hooks";
import { ROLE_LABEL } from "@/workflow/config";
import { usePageTitle } from "@/store/hooks";
import { BRAND } from "@/config/brand";

export function AccessDenied() {
  const user = useCurrentUser();
  usePageTitle("Access denied", BRAND.name);
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center" role="alert">
      <ShieldAlert className="size-10 text-bad" aria-hidden />
      <h1 className="font-display text-2xl font-semibold">Access denied</h1>
      <p className="text-muted">
        Your role ({ROLE_LABEL[user.role]}) does not include this page. Each department only sees and changes its own records.
        Switch the demo role in the top bar, or go back to your dashboard.
      </p>
      <Link href="/dashboard" className="touch inline-flex items-center rounded-md bg-signal px-4 text-sm font-medium text-white hover:bg-signal-dark">Go to dashboard</Link>
    </div>
  );
}
