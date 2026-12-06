// Fixed demo date. Business logic never reads the real clock, so overdue states never drift.
export const MOCK_TODAY = "2026-06-15";
export const MOCK_DAY_START_HOUR = 9;

/** ISO timestamp for the demo clock: today at 09:00 plus `tick` minutes. Rolls the date forward past midnight. */
export function stampAt(tick: number): string {
  const total = MOCK_DAY_START_HOUR * 60 + tick;
  const day = Math.floor(total / 1440);
  const rest = total % 1440;
  const h = String(Math.floor(rest / 60)).padStart(2, "0");
  const m = String(rest % 60).padStart(2, "0");
  return `${addDays(MOCK_TODAY, day)}T${h}:${m}:00`;
}
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  const ms = new Date(`${b.slice(0, 10)}T00:00:00Z`).getTime() - new Date(`${a.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.round(ms / 86_400_000);
}

export const isOverdue = (due: string) => due.slice(0, 10) < MOCK_TODAY;
