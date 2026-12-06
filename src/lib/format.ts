import { MOCK_TODAY, daysBetween } from "@/config/mockClock";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "Not set";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
export function fmtDateTime(iso: string): string {
  return `${fmtDate(iso)}, ${iso.slice(11, 16)}`;
}
export function fmtMoney(n: number): string {
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(2)} Cr`;
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
}
export const fmtKw = (n: number) => `${n} kW`;
export function relDays(iso: string): string {
  const d = daysBetween(iso, MOCK_TODAY);
  if (d === 0) return "today";
  if (d === 1) return "yesterday";
  if (d > 1) return `${d} days ago`;
  if (d === -1) return "tomorrow";
  return `in ${-d} days`;
}
export const monthKey = (iso: string) => iso.slice(0, 7);
export const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(2, 4)}`;
export const initials = (name: string) => name.split(" ").filter((p) => /^[A-Za-z]/.test(p)).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
