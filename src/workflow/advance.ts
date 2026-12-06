import type {
  ActionKind, ActivityEntry, NotificationItem, Order, Role, Task, User,
} from "@/lib/types";
import { ROLE_LABEL, STAGES, REMARKS_REQUIRED, ACTION_LABEL, stageOf, departmentRole } from "./config";
import { addDays } from "@/config/mockClock";

export interface Actor { id: string; name: string; role: Role }

export interface AdvanceOptions {
  /** ISO timestamp from the demo clock. */
  now: string;
  /** Mandatory for Super Admin actions and for any skip. */
  overrideReason?: string;
  /** Stage the caller wants to reach. Anything other than the next stage is a skip. */
  targetStage?: number;
  /** For reassign. */
  reassignToUserId?: string;
  /** Directory used to pick assignees for new tasks and to resolve names. */
  users?: User[];
  /** Existing tasks of this order, so a stage that already has an open task is not given a second one. */
  existingTasks?: Task[];
  /** Seed so ids are deterministic and the function stays pure. */
  idSeed?: number;
}

export interface CloseTasks { orderId: string; stage: number; mode: "complete" | "remove" }
export interface Effects {
  newTasks: Task[];
  closeTasks: CloseTasks[];
  reassignTasks: { orderId: string; stage: number; assigneeId: string }[];
  notifications: NotificationItem[];
  activity: ActivityEntry[];
}
export type ErrorCode =
  | "closed" | "action_not_allowed" | "role_not_allowed" | "remarks_required"
  | "override_reason_required" | "skip_blocked" | "bad_target" | "reassign_target_required";
export type AdvanceResult =
  | { ok: true; order: Order; effects: Effects }
  | { ok: false; code: ErrorCode; error: string };

const fail = (code: ErrorCode, error: string): AdvanceResult => ({ ok: false, code, error });

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Choose an assignee for a stage from the directory. Deterministic per order. */
export function pickAssignee(users: User[] | undefined, department: string, stage: number, orderId: string): string | null {
  if (!users) return null;
  const pool = users.filter((u) => u.active && u.department === department && u.role !== "super_admin");
  if (!pool.length) return null;
  const title = stage === 10 || stage === 11 ? "Procurement Executive" : stage === 12 || stage === 13 ? "Installation Executive" : null;
  const titled = title ? pool.filter((u) => u.title === title) : [];
  const list = titled.length ? titled : pool;
  return list[hash(orderId + stage) % list.length].id;
}

/** Actions this actor can take on this order right now. Used by UI and by tests. */
export function availableActions(order: Order, role: Role): ActionKind[] {
  if (order.status === "Closed" || order.status === "Cancelled") return [];
  const st = stageOf(order.stage);
  if (role !== "super_admin" && !st.allowedRoles.includes(role)) return [];
  return st.actions;
}

export function progressPct(order: Pick<Order, "stage" | "status">): number {
  if (order.status === "Closed") return 100;
  return Math.round(((order.stage - 1) / STAGES.length) * 100);
}

export function advanceOrder(
  order: Order,
  action: ActionKind,
  actor: Actor,
  remarks?: string,
  opts: AdvanceOptions = { now: "" },
): AdvanceResult {
  const now = opts.now;
  const seed = opts.idSeed ?? 0;
  let n = 0;
  const mk = (kind: string) => `${kind}-${seed}-${++n}`;
  const clean = (remarks ?? "").trim();
  const reason = (opts.overrideReason ?? "").trim();
  const st = stageOf(order.stage);

  if (order.status === "Closed" || order.status === "Cancelled") {
    return fail("closed", "This order is closed. No further stage actions are possible.");
  }
  if (!st.actions.includes(action)) {
    return fail("action_not_allowed", `${ACTION_LABEL[action]} is not available at ${st.name}.`);
  }
  const isSuper = actor.role === "super_admin";
  if (!isSuper && !st.allowedRoles.includes(actor.role)) {
    return fail("role_not_allowed", `${ROLE_LABEL[actor.role]} cannot act on ${st.name}. This stage belongs to ${st.department}.`);
  }
  if (REMARKS_REQUIRED.includes(action) && clean.length < 3) {
    return fail("remarks_required", `${ACTION_LABEL[action]} needs remarks. Add a short reason.`);
  }

  const advancing = action === "mark_completed" || action === "approve";
  const target = opts.targetStage ?? (advancing ? order.stage + 1 : order.stage);
  const isSkip = advancing && opts.targetStage !== undefined && opts.targetStage > order.stage + 1;
  if (advancing && opts.targetStage !== undefined && (opts.targetStage <= order.stage || opts.targetStage > STAGES.length)) {
    return fail("bad_target", "That target stage is not valid.");
  }
  if (isSkip && !isSuper) {
    return fail("skip_blocked", "A stage cannot be skipped. Only Super Admin can override, with a reason.");
  }
  // Every Super Admin stage action except reassign is an override and needs a reason.
  const needsOverride = isSuper && action !== "reassign";
  if ((needsOverride || isSkip) && reason.length < 3) {
    return fail("override_reason_required", "Super Admin overrides need a reason. It is written to the activity log.");
  }

  const effects: Effects = { newTasks: [], closeTasks: [], reassignTasks: [], notifications: [], activity: [] };
  const log = (text: string, kind: string, extra?: string) =>
    effects.activity.push({
      id: mk("act"), orderId: order.id, actorId: actor.id, actorName: actor.name, actorRole: actor.role,
      text, kind, at: now, remarks: extra,
    });
  const notify = (role: Role, title: string, kind: NotificationItem["kind"], body?: string) =>
    effects.notifications.push({
      id: mk("ntf"), toRole: role, title, body: body ?? `${order.id} · ${order.customerName}`,
      orderId: order.id, taskId: null, kind, createdAt: now, read: false, sample: false,
    });
  const makeTask = (stage: number, title: string, department: Task["department"], extra: Partial<Task> = {}): Task => {
    const assigneeId = pickAssignee(opts.users, department, stage, order.id);
    return {
      id: mk("tsk"), orderId: order.id, stage, title, department, assigneeId, status: assigneeId ? "Assigned" : "Not Started",
      priority: order.priority, dueDate: addDays(now, stageOf(stage).slaDays), createdAt: now, completedAt: null, ...extra,
    };
  };
  const overrideNote = needsOverride || isSkip ? `Override by Super Admin. Reason: ${reason}` : undefined;

  const next: Order = { ...order };

  if (action === "reassign") {
    if (!opts.reassignToUserId) return fail("reassign_target_required", "Choose who to reassign this order to.");
    const to = opts.users?.find((u) => u.id === opts.reassignToUserId);
    next.assigneeId = opts.reassignToUserId;
    effects.reassignTasks.push({ orderId: order.id, stage: order.stage, assigneeId: opts.reassignToUserId });
    log(`Reassigned ${st.name} to ${to?.name ?? "another user"}`, "reassign", clean || undefined);
    if (to) notify(to.role, `${order.id} was reassigned to you`, "assignment");
    return { ok: true, order: next, effects };
  }

  if (advancing) {
    const reachedStage = isSkip ? target : order.stage + 1;
    const tmplFrom = stageOf(Math.max(1, reachedStage - 1));
    // Close the current stage and any stages that were skipped.
    for (let s = order.stage; s < reachedStage; s++) effects.closeTasks.push({ orderId: order.id, stage: s, mode: "complete" });

    // Flags and notifications come from the last completed stage. Tasks for stages we land on or pass
    // are collected from every stage that was completed, so a Super Admin skip does not lose later tasks.
    const tmpl = tmplFrom.onComplete;
    const seen = new Set<string>();
    let makeAvailable = false;
    let closes = false;
    let dupes = 0;
    for (let s = order.stage; s < reachedStage; s++) {
      const t = stageOf(s).onComplete;
      makeAvailable ||= !!t.makeAvailableToExecution;
      closes ||= !!t.closesOrder;
      for (const tt of t.tasks) {
        if (tt.stage < reachedStage || seen.has(tt.title)) continue;
        seen.add(tt.title);
        // A task that is still open from an earlier pass (for example after a rework loop) is not created twice.
        if ((opts.existingTasks ?? []).some((x) => x.orderId === order.id && x.stage === tt.stage && x.title === tt.title && x.status !== "Completed")) { dupes++; continue; }
        effects.newTasks.push(makeTask(tt.stage, tt.title, tt.department));
      }
    }
    // Make sure the stage we land on has an open task, for example after a send-back removed it.
    const landing = stageOf(reachedStage);
    const hasOpen = (opts.existingTasks ?? []).some((t) => t.orderId === order.id && t.stage === reachedStage && t.status !== "Completed");
    if (!effects.newTasks.some((t) => t.stage === reachedStage) && !hasOpen && !closes) {
      effects.newTasks.push(makeTask(reachedStage, `Continue: ${landing.name}`, landing.department));
    }
    for (const t of effects.newTasks) log(`Created task "${t.title}" for ${t.department}`, "task");
    // If any task for this handoff is already open, this is a repeat after a rework loop. Do not notify again.
    const repeat = dupes > 0;
    if (!repeat) for (const nt of tmpl.notify) notify(nt.role, nt.title, nt.kind);

    next.stage = reachedStage;
    next.stageEnteredAt = now.slice(0, 10);
    next.status = "Active";
    const landingTask = effects.newTasks.find((t) => t.stage === reachedStage)
      ?? (opts.existingTasks ?? []).find((t) => t.orderId === order.id && t.stage === reachedStage && t.status !== "Completed");
    next.assigneeId = landingTask ? landingTask.assigneeId : null;
    if (makeAvailable) next.peAvailable = true;
    if (closes) { next.status = "Closed"; next.completedAt = now.slice(0, 10); next.assigneeId = effects.newTasks[0]?.assigneeId ?? null; }

    const verb = action === "approve" ? "Approved" : "Completed";
    if (isSkip) {
      log(`Override: moved from ${st.name} to ${stageOf(reachedStage).name}, skipping ${reachedStage - order.stage - 1} stage(s)`, "override", overrideNote);
    } else {
      log(`${verb} ${st.name}. Moved to ${stageOf(reachedStage).name}${closes ? ". Order closed" : ""}`, "stage", overrideNote ?? (clean || undefined));
    }
    effects.activity.unshift(effects.activity.pop()!); // the stage move is listed before the tasks it created
    return { ok: true, order: next, effects };
  }

  // reject or request_revision
  if (order.stage === 1) {
    // Rejecting an enquiry ends it.
    next.status = "Cancelled";
    effects.closeTasks.push({ orderId: order.id, stage: 1, mode: "remove" });
    log(`Rejected the enquiry`, "reject", overrideNote ? `${clean}. ${overrideNote}` : clean);
    return { ok: true, order: next, effects };
  }
  const prev = stageOf(order.stage - 1);
  effects.closeTasks.push({ orderId: order.id, stage: order.stage, mode: "remove" });
  const label = action === "reject" ? "Rejected" : "Revision requested";
  const revision = makeTask(prev.id, `${action === "reject" ? "Rework after rejection" : "Revise"}: ${prev.name}`, prev.department, {
    status: "Revision Required", priority: "High", dueDate: addDays(now, 3),
  });
  effects.newTasks.push(revision);
  notify(departmentRole(prev.department), `${label} on ${order.id}: ${prev.name}`, "revision", clean);
  next.stage = prev.id;
  next.stageEnteredAt = now.slice(0, 10);
  next.status = action === "reject" ? "Rejected" : "Revision Required";
  next.assigneeId = revision.assigneeId;
  log(`${label} at ${st.name}. Sent back to ${prev.name}`, action, overrideNote ? `${clean}. ${overrideNote}` : clean);
  return { ok: true, order: next, effects };
}
