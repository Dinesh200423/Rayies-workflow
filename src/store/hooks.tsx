"use client";
import * as React from "react";
import { useStore } from "./useStore";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    Promise.resolve(useStore.persist.rehydrate()).finally(() => useStore.getState().setHydrated());
  }, []);
  return <>{children}</>;
}

export function useCurrentUser() {
  const userId = useStore((s) => s.session.userId);
  const users = useStore((s) => s.users);
  return users.find((u) => u.id === userId) ?? users[0];
}

export function usePageTitle(title: string, brand: string) {
  React.useEffect(() => { document.title = `${title} · ${brand}`; }, [title, brand]);
}
