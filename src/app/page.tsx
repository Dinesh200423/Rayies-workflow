"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/store/useStore";
import { PageSkeleton } from "@/components/ui/states";

export default function Home() {
  const router = useRouter();
  const hydrated = useStore((s) => s.hydrated);
  const authed = useStore((s) => s.session.authed);
  useEffect(() => { if (hydrated) router.replace(authed ? "/dashboard" : "/login"); }, [hydrated, authed, router]);
  return <PageSkeleton />;
}
