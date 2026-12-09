import { describe, expect, it } from "vitest";
import { buildSeed } from "@/data/seed";
import { NO_FILTER, byDepartment, byStage, byStatus, filterOrders, installationProgress, isDelayed, kpis, monthly, monthsBack, pendingByEmployee, procurementStatus, tasksFor } from "./analytics";

const seed = buildSeed();

describe("analytics", () => {
  it("lists months back from the demo date, oldest first", () => {
    expect(monthsBack(3, "2026-06-15")).toEqual(["2026-04", "2026-05", "2026-06"]);
    expect(monthsBack(2, "2026-01-10")).toEqual(["2025-12", "2026-01"]);
  });
  it("counts orders consistently across every breakdown", () => {
    const k = kpis(seed.orders, seed.tasks);
    expect(k.total).toBe(seed.orders.length);
    expect(k.active + seed.orders.filter((o) => o.status === "Closed" || o.status === "Cancelled").length).toBe(k.total);
    expect(byStage(seed.orders).reduce((a, r) => a + r.count, 0)).toBe(k.active);
    expect(byStatus(seed.orders).reduce((a, r) => a + r.count, 0)).toBe(k.total);
    expect(byDepartment(seed.orders, seed.tasks).reduce((a, r) => a + r.orders, 0)).toBe(k.active);
  });
  it("filters by site type and by department", () => {
    const res = filterOrders(seed.orders, { ...NO_FILTER, siteType: "Industrial" });
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((o) => o.siteType === "Industrial")).toBe(true);
    const tech = filterOrders(seed.orders, { ...NO_FILTER, department: "Technical" });
    expect(tech.every((o) => o.stage >= 3 && o.stage <= 15)).toBe(true);
    expect(tasksFor(seed.tasks, tech).every((t) => tech.some((o) => o.id === t.orderId))).toBe(true);
  });
  it("monthly volume fills empty months and keeps totals", () => {
    const m = monthly(seed.orders, 12);
    expect(m).toHaveLength(12);
    expect(m.reduce((a, r) => a + r.created, 0)).toBeLessThanOrEqual(seed.orders.length);
  });
  it("delayed orders are open and past target", () => {
    expect(seed.orders.filter(isDelayed).every((o) => o.status !== "Closed" && o.targetDate < "2026-06-15")).toBe(true);
  });
  it("pending work per employee only counts open tasks and omits Super Admin", () => {
    const rows = pendingByEmployee(seed.tasks, seed.users);
    expect(rows.some((r) => r.name === "Meera Iyer")).toBe(false);
    expect(rows.reduce((a, r) => a + r.pending, 0)).toBeLessThanOrEqual(seed.tasks.filter((t) => t.status !== "Completed").length);
  });
  it("procurement and installation views only cover orders in those stages", () => {
    expect(procurementStatus(seed.orders).reduce((a, r) => a + r.count, 0)).toBe(seed.orders.filter((o) => o.status !== "Closed" && o.status !== "Cancelled" && o.stage >= 10 && o.stage <= 12).length);
    expect(installationProgress(seed.orders).every((r) => r.progress >= 0 && r.progress <= 100)).toBe(true);
  });
});
