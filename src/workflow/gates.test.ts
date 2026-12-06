import { describe, expect, it } from "vitest";
import { stageGate } from "./gates";
import { newOrder } from "@/data/factory";
import type { Order } from "@/lib/types";

const at = (stage: number, patch: Partial<Order> = {}): Order =>
  ({ ...newOrder({ id: "T-1", customerId: "c", customerName: "x", site: "s", city: "c", siteType: "Residential", capacityKw: 5, priority: "Low", assigneeId: null, createdAt: "2026-06-01", stage }), ...patch });

describe("stage gates", () => {
  it("blocks documentation until every required document is verified", () => {
    const doc = (status: "Verified" | "Uploaded") => ({ id: "d", orderId: "T-1", name: "n", required: true, status, fileName: "", rejectReason: "", updatedAt: "" });
    expect(stageGate(at(8), [])).toMatch(/empty/);
    expect(stageGate(at(8), [doc("Uploaded")])).toMatch(/1 required/);
    expect(stageGate(at(8), [doc("Verified")])).toBeNull();
  });
  it("blocks procurement until delivered", () => {
    expect(stageGate(at(10), [])).toMatch(/supplier/);
    const o = at(10); o.procurement = { ...o.procurement, supplier: "S", poRef: "PO-1", status: "In transit" };
    expect(stageGate(o, [])).toMatch(/Delivered/);
    o.procurement = { ...o.procurement, status: "Delivered" };
    expect(stageGate(o, [])).toBeNull();
  });
  it("blocks inspection, installation, QC, commissioning and handover until done", () => {
    expect(stageGate(at(11), [])).toMatch(/inspection/);
    expect(stageGate(at(12), [])).toMatch(/installation/);
    expect(stageGate(at(13), [])).toMatch(/Quality/);
    expect(stageGate(at(14), [])).toMatch(/commissioning/);
    expect(stageGate(at(17), [])).toMatch(/handover/);
    const done = (n: number) => Array.from({ length: n }, (_, i) => ({ id: String(i), label: "x", done: true }));
    const o = at(12); o.installation = { ...o.installation, checklist: done(5), progress: 100 };
    expect(stageGate(o, [])).toMatch(/team/);
    o.installation = { ...o.installation, team: "T", startDate: "2026-06-16", endDate: "2026-06-20", progress: 60 };
    expect(stageGate(o, [])).toMatch(/60%/);
    o.installation = { ...o.installation, progress: 100 };
    expect(stageGate(o, [])).toBeNull();
  });
  it("has no gate on stages that only need the owner's say-so", () => {
    for (const s of [1, 2, 3, 4, 5, 6, 7, 9, 15, 16]) expect(stageGate(at(s), []), `stage ${s}`).toBeNull();
  });
});
