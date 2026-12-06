import { describe, expect, it } from "vitest";
import { BRAND } from "@/config/brand";
import { buildSeed } from "./seed";
import { stageOf } from "@/workflow/config";

describe("seed data", () => {
  const seed = buildSeed();
  it("has about 30 orders spread across all 18 stages and about 15 users", () => {
    expect(seed.orders).toHaveLength(30);
    expect(seed.users).toHaveLength(15);
    for (let s = 1; s <= 18; s++) expect(seed.orders.some((o) => o.stage === s), `stage ${s}`).toBe(true);
  });
  it("uses the brand prefix for every order id", () => {
    expect(seed.orders.every((o) => o.id.startsWith(`${BRAND.orderPrefix}-2026-`))).toBe(true);
  });
  it("contains the three named sample orders", () => {
    const find = (kw: number, type: string, stage: number) => seed.orders.find((o) => o.capacityKw === kw && o.siteType === type && o.stage === stage);
    expect(find(10, "Industrial", 4)).toBeDefined();
    expect(find(15, "Residential", 8)).toBeDefined();
    expect(find(25, "Industrial", 10)).toBeDefined();
  });
  it("has an open task for the owning department of every active order's stage", () => {
    for (const o of seed.orders.filter((x) => x.status !== "Closed" && x.stage < 18)) {
      const open = seed.tasks.filter((t) => t.orderId === o.id && t.stage === o.stage && t.status !== "Completed");
      expect(open.length, o.id).toBeGreaterThan(0);
      expect(open.some((t) => t.department === stageOf(o.stage).department), o.id).toBe(true);
    }
  });
  it("has history and no task dated after the demo date", () => {
    for (const o of seed.orders) expect(seed.activity.some((a) => a.orderId === o.id)).toBe(true);
    expect(seed.tasks.every((t) => t.createdAt.slice(0, 10) <= "2026-06-15")).toBe(true);
  });
  it("has overdue tasks and unread notifications for every role", () => {
    expect(seed.tasks.some((t) => t.status === "Overdue")).toBe(true);
    for (const r of ["super_admin", "sales", "technical", "admin", "product_execution"]) {
      expect(seed.notifications.some((n) => n.toRole === r && !n.read), r).toBe(true);
    }
  });
});
