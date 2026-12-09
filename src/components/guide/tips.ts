"use client";
import { create } from "zustand";
import type { Role } from "@/lib/types";

/** Which roles have closed the getting-started card. Kept in this browser only. */
const KEY = "workflow-demo-tips-v1";
interface TipsState { loaded: boolean; hidden: Role[]; load: () => void; hide: (r: Role) => void; showAgain: () => void }

const save = (hidden: Role[]) => { try { localStorage.setItem(KEY, JSON.stringify(hidden)); } catch { /* storage can be blocked */ } };

export const useTips = create<TipsState>((set, get) => ({
  loaded: false,
  hidden: [],
  load: () => {
    if (get().loaded) return;
    let hidden: Role[] = [];
    try { hidden = JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { /* ignore */ }
    set({ loaded: true, hidden });
  },
  hide: (r) => { const hidden = Array.from(new Set([...get().hidden, r])); save(hidden); set({ hidden }); },
  showAgain: () => { save([]); set({ hidden: [] }); },
}));
