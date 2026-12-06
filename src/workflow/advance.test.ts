import { describe, expect, it } from "vitest";
import { BRAND } from "@/config/brand";
import { advanceOrder, availableActions, progressPct, type Actor } from "./advance";
import { ACTION_LABEL, ROLES, ROLE_LABEL, STAGES, stageOf } from "./config";
import { newOrder } from "@/data/factory";
import { DEMO_USER_BY_ROLE, SEED_USERS } from "@/data/users";
import { applyEffects, type Slices } from "./apply";
import type { Order, Role } from "@/lib/types";

const actorFor = (role: Role): Actor => {
  const u = SEED_USERS.find((x) => x.id === DEMO_USER_BY_ROLE[role])!;
  return { id: u.id, name: u.name, role: u.role };
};
const mk = (stage = 1): Order =>
  newOrder({
    id: `${BRAND.orderPrefix}-2026-900`, customerId: "c1", customerName: "Test Customer", site: "Test site", city: "Pune",
    siteType: "Residential", capacityKw: 5, priority: "Medium", assigneeId: null, createdAt: "2026-06-01", stage,
  });
const opts = (extra = {}) => ({ now: "2026-06-15T09:00:00", users: SEED_USERS, ...extra });

describe("advanceOrder: happy path", () => {
  it("moves a new order through all 18 stages with the owning role at each step", () => {
    let slices: Slices = { orders: [mk(1)], tasks: [], notifications: [], activity: [] };
    let order = slices.orders[0];
    for (let stage = 1; stage < 17; stage++) {
      const st = stageOf(stage);
      expect(order.stage).toBe(stage);
      const res = advanceOrder(order, "mark_completed", actorFor(st.allowedRoles[0]), undefined, opts({ idSeed: stage }));
      expect(res.ok, `stage ${stage}`).toBe(true);
      if (!res.ok) return;
      expect(res.order.stage).toBe(stage + 1);
      expect(res.effects.activity.length).toBeGreaterThan(0);
      slices = applyEffects(slices, res.order, res.effects, "2026-06-15T09:00:00");
      order = res.order;
    }
    // Stage 17 closes the order.
    const last = advanceOrder(order, "mark_completed", actorFor("admin"), undefined, opts({ idSeed: 99 }));
    expect(last.ok).toBe(true);
    if (!last.ok) return;
    expect(last.order.status).toBe("Closed");
    expect(last.order.stage).toBe(18);
    expect(progressPct(last.order)).toBe(100);
    slices = applyEffects(slices, last.order, last.effects, "2026-06-15T09:00:00");
    // After closing, nothing more can be done.
    expect(advanceOrder(last.order, "mark_completed", actorFor("admin"), undefined, opts()).ok).toBe(false);
    // Every closed stage task is completed.
    expect(slices.tasks.filter((t) => t.stage < 18).every((t) => t.status === "Completed")).toBe(true);
  });

  it("creates the next department's task and a notification on each documented handoff", () => {
    const cases: { stage: number; role: Role; task: string; dept: string; notified?: Role[] }[] = [
      { stage: 2, role: "sales", task: "site survey", dept: "Technical", notified: ["technical"] },
      { stage: 5, role: "technical", task: "customer for approval", dept: "Sales", notified: ["sales", "super_admin"] },
      { stage: 6, role: "sales", task: "work order", dept: "Admin", notified: ["admin"] },
      { stage: 8, role: "admin", task: "approvals and subsidy", dept: "Admin", notified: ["product_execution"] },
      { stage: 10, role: "product_execution", task: "Inspect", dept: "Product Execution" },
      { stage: 11, role: "product_execution", task: "Install", dept: "Product Execution" },
      { stage: 12, role: "product_execution", task: "commissioning", dept: "Technical", notified: ["technical"] },
      { stage: 15, role: "technical", task: "documentation", dept: "Admin", notified: ["admin", "super_admin"] },
      { stage: 17, role: "admin", task: "after-sales", dept: "Admin", notified: ["sales", "super_admin"] },
    ];
    for (const c of cases) {
      const res = advanceOrder(mk(c.stage), "mark_completed", actorFor(c.role), undefined, opts());
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      const t = res.effects.newTasks.find((x) => x.title.toLowerCase().includes(c.task.toLowerCase()));
      expect(t, `task at stage ${c.stage}`).toBeDefined();
      expect(t!.department).toBe(c.dept);
      for (const r of c.notified ?? []) expect(res.effects.notifications.some((n) => n.toRole === r), `${r} notified at ${c.stage}`).toBe(true);
    }
  });

  it("makes the order available to Product Execution when documents are verified", () => {
    const before = mk(8);
    expect(before.peAvailable).toBe(false);
    const res = advanceOrder(before, "mark_completed", actorFor("admin"), undefined, opts());
    expect(res.ok && res.order.peAvailable).toBe(true);
  });

  it("writes an activity entry with actor and time", () => {
    const res = advanceOrder(mk(3), "mark_completed", actorFor("technical"), undefined, opts());
    if (!res.ok) throw new Error(res.error);
    const entry = res.effects.activity.find((a) => a.kind === "stage")!;
    expect(entry.actorName).toBe(actorFor("technical").name);
    expect(entry.at).toBe("2026-06-15T09:00:00");
  });
});

describe("advanceOrder: rules", () => {
  it("blocks skipping a stage for everyone but Super Admin", () => {
    for (const role of ["sales", "technical"] as Role[]) {
      const res = advanceOrder(mk(3), "mark_completed", actorFor(role), undefined, opts({ targetStage: 6 }));
      expect(res.ok).toBe(false);
    }
    const tech = advanceOrder(mk(3), "mark_completed", actorFor("technical"), undefined, opts({ targetStage: 6 }));
    expect(!tech.ok && tech.code).toBe("skip_blocked");
  });

  it("lets Super Admin skip only with a reason, and logs the reason", () => {
    const noReason = advanceOrder(mk(3), "mark_completed", actorFor("super_admin"), undefined, opts({ targetStage: 6 }));
    expect(!noReason.ok && noReason.code).toBe("override_reason_required");
    const ok = advanceOrder(mk(3), "mark_completed", actorFor("super_admin"), undefined, opts({ targetStage: 6, overrideReason: "Customer pre-approved by phone" }));
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    expect(ok.order.stage).toBe(6);
    const entry = ok.effects.activity.find((a) => a.kind === "override")!;
    expect(entry.remarks).toContain("Customer pre-approved by phone");
  });

  it("needs a reason for any Super Admin stage action", () => {
    const res = advanceOrder(mk(4), "mark_completed", actorFor("super_admin"), undefined, opts());
    expect(!res.ok && res.code).toBe("override_reason_required");
    const ok = advanceOrder(mk(4), "mark_completed", actorFor("super_admin"), undefined, opts({ overrideReason: "Technical lead on leave" }));
    expect(ok.ok).toBe(true);
  });

  it("blocks Reject and Request revision without remarks, and allows them with remarks", () => {
    for (const action of ["reject", "request_revision"] as const) {
      for (const remarks of [undefined, "", "  "]) {
        const res = advanceOrder(mk(6), action, actorFor("sales"), remarks, opts());
        expect(!res.ok && res.code).toBe("remarks_required");
      }
      const ok = advanceOrder(mk(6), action, actorFor("sales"), "Customer wants a larger system", opts());
      expect(ok.ok).toBe(true);
      if (!ok.ok) continue;
      expect(ok.order.stage).toBe(5);
      expect(ok.order.status).toBe(action === "reject" ? "Rejected" : "Revision Required");
      expect(ok.effects.newTasks[0].department).toBe("Technical");
      expect(ok.effects.notifications.some((n) => n.toRole === "technical")).toBe(true);
      expect(ok.effects.activity[0].remarks).toBe("Customer wants a larger system");
    }
  });

  it("returns to Active once the revised stage is completed again", () => {
    const sent = advanceOrder(mk(6), "request_revision", actorFor("sales"), "Add a battery option", opts());
    if (!sent.ok) throw new Error(sent.error);
    const redo = advanceOrder(sent.order, "mark_completed", actorFor("technical"), undefined, opts());
    expect(redo.ok && redo.order.status).toBe("Active");
  });

  it("rejecting an enquiry ends it", () => {
    const res = advanceOrder(mk(1), "reject", actorFor("sales"), "Outside our service area", opts());
    expect(res.ok && res.order.status).toBe("Cancelled");
    expect(advanceOrder(mk(1), "request_revision", actorFor("sales"), "x y z", opts()).ok).toBe(false);
  });

  it("reassigns and notifies the new owner", () => {
    const res = advanceOrder(mk(3), "reassign", actorFor("technical"), "Site engineer is closer", opts({ reassignToUserId: "u06" }));
    if (!res.ok) throw new Error(res.error);
    expect(res.order.assigneeId).toBe("u06");
    expect(res.effects.notifications[0].toRole).toBe("technical");
    const missing = advanceOrder(mk(3), "reassign", actorFor("technical"), undefined, opts());
    expect(!missing.ok && missing.code).toBe("reassign_target_required");
  });

  it("only offers actions that exist on the stage", () => {
    expect(availableActions(mk(18), "admin")).toEqual(["reassign"]);
    expect(availableActions(mk(1), "sales")).not.toContain("request_revision");
  });
});

describe("advanceOrder: a role may only act on its own stage", () => {
  it("refuses every role outside its stage, for every stage", () => {
    for (const st of STAGES) {
      if (st.id === 18) continue;
      for (const role of ROLES) {
        if (role === "super_admin") continue;
        const res = advanceOrder(mk(st.id), "mark_completed", actorFor(role), undefined, opts());
        if (st.allowedRoles.includes(role)) expect(res.ok, `${role} @ ${st.id}`).toBe(true);
        else {
          expect(res.ok, `${ROLE_LABEL[role]} must be refused at stage ${st.id}`).toBe(false);
          expect(!res.ok && res.code).toBe("role_not_allowed");
        }
      }
    }
  });

  it("refuses a disallowed action label", () => {
    const res = advanceOrder(mk(18), "mark_completed", actorFor("admin"), undefined, opts());
    expect(!res.ok && res.code).toBe("action_not_allowed");
    expect(ACTION_LABEL.mark_completed).toBe("Mark completed");
  });
});

describe("advanceOrder: regressions from review", () => {
  it("keeps an assignee and an open task when 16 moves to 17", () => {
    let slices: Slices = { orders: [mk(15)], tasks: [], notifications: [], activity: [] };
    let order = slices.orders[0];
    for (const role of ["technical", "admin"] as Role[]) {
      const r = advanceOrder(order, "mark_completed", actorFor(role), undefined, opts({ existingTasks: slices.tasks }));
      if (!r.ok) throw new Error(r.error);
      slices = applyEffects(slices, r.order, r.effects, "2026-06-15T09:00:00");
      order = r.order;
    }
    expect(order.stage).toBe(17);
    expect(order.assigneeId).not.toBeNull();
    expect(slices.tasks.some((t) => t.stage === 17 && t.status !== "Completed")).toBe(true);
  });

  it("recreates the stage task if a send-back removed it", () => {
    const sent = advanceOrder(mk(17), "request_revision", actorFor("admin"), "Fix the final pack", opts());
    if (!sent.ok) throw new Error(sent.error);
    const again = advanceOrder(sent.order, "mark_completed", actorFor("admin"), undefined, opts({ existingTasks: [] }));
    if (!again.ok) throw new Error(again.error);
    expect(again.effects.newTasks.some((t) => t.stage === 17)).toBe(true);
  });

  it("applies side effects of every skipped stage on an override skip", () => {
    const res = advanceOrder(mk(7), "mark_completed", actorFor("super_admin"), undefined, opts({ targetStage: 10, overrideReason: "Urgent customer" }));
    if (!res.ok) throw new Error(res.error);
    expect(res.order.peAvailable).toBe(true);
    expect(res.effects.newTasks.some((t) => t.stage === 10 && t.department === "Product Execution")).toBe(true);
  });
});

describe("advanceOrder: rework loop", () => {
  it("does not duplicate downstream tasks or notifications when installation is completed twice", () => {
    let slices: Slices = { orders: [mk(12)], tasks: [], notifications: [], activity: [] };
    const step = (action: "mark_completed" | "reject", role: Role, remarks?: string) => {
      const order = slices.orders[0];
      const r = advanceOrder(order, action, actorFor(role), remarks, opts({ existingTasks: slices.tasks }));
      if (!r.ok) throw new Error(r.error);
      slices = applyEffects(slices, r.order, r.effects, "2026-06-15T09:00:00");
    };
    step("mark_completed", "product_execution"); // 12 -> 13: QC task + technical commissioning prep + notify
    const techTasks = () => slices.tasks.filter((t) => t.stage === 14 && t.status !== "Completed" && t.department === "Technical").length;
    const techNotes = () => slices.notifications.filter((n) => n.toRole === "technical").length;
    expect(techTasks()).toBe(1);
    step("reject", "product_execution", "Panels misaligned"); // 13 -> 12
    step("mark_completed", "product_execution"); // 12 -> 13 again
    expect(techTasks()).toBe(1);
    expect(techNotes()).toBe(1);
    expect(slices.tasks.filter((t) => t.stage === 13 && t.status !== "Completed").length).toBe(1);
  });
});

describe("branding", () => {
  it("builds order ids from the brand prefix", () => {
    expect(mk().id.startsWith(`${BRAND.orderPrefix}-`)).toBe(true);
  });
});
