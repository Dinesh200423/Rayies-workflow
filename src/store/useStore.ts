"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  ActionKind, ActivityEntry, Customer, DocumentItem, Order, Priority, Role, SiteType, Task, TaskStatus, User, CommentItem,
} from "@/lib/types";
import { buildSeed, type SeedData } from "@/data/seed";
import { DEMO_USER_BY_ROLE } from "@/data/users";
import { newOrder } from "@/data/factory";
import { stampAt, MOCK_TODAY } from "@/config/mockClock";
import { orderId } from "@/config/brand";
import { advanceOrder, type Actor, type AdvanceResult } from "@/workflow/advance";
import { applyEffects } from "@/workflow/apply";
import { stageGate } from "@/workflow/gates";
import { departmentRole } from "@/workflow/config";
import { canEditRecord, type RecordKey } from "@/lib/permissions";

export const STORE_KEY = "workflow-demo-state-v1";

interface Session { authed: boolean; userId: string }

export interface RunOptions {
  remarks?: string;
  overrideReason?: string;
  targetStage?: number;
  reassignToUserId?: string;
}
export type Result = { ok: true; message?: string; orderId?: string } | { ok: false; error: string };

interface State extends SeedData {
  session: Session;
  tick: number;
  nextOrderNo: number;
  hydrated: boolean;

  setHydrated: () => void;
  reset: () => void;
  login: (userId: string) => Result;
  loginAsRole: (role: Role) => void;
  logout: () => void;
  switchRole: (role: Role) => void;

  runAction: (orderId: string, action: ActionKind, opts?: RunOptions) => AdvanceResult | { ok: false; code: "gate"; error: string };
  updateRecord: <K extends RecordKey>(orderId: string, key: K, patch: (o: Order) => Order, text: string) => Result;
  setDocument: (orderId: string, docId: string, patch: Partial<DocumentItem>, text: string) => Result;
  addDocumentFiles: (orderId: string, docId: string, fileName: string) => Result;
  updateTaskStatus: (taskId: string, status: TaskStatus) => Result;
  reassignTask: (taskId: string, userId: string) => Result;
  createEnquiry: (input: EnquiryInput) => Result;
  createOrder: (input: OrderInput) => Result;
  addComment: (orderId: string, text: string) => Result;
  addCustomer: (c: Omit<Customer, "id">) => Result;
  markRead: (id: string, read?: boolean) => void;
  markAllRead: (role: Role) => void;
  createUser: (u: Omit<User, "id" | "email" | "phone"> & { email?: string }) => Result;
  updateUser: (id: string, patch: Partial<User>) => Result;
  toggleUserActive: (id: string) => Result;
  resetPassword: (id: string) => Result;
}

export interface EnquiryInput {
  customerName: string; contact: string; phone: string; email: string; city: string; site: string;
  siteType: SiteType; capacityKw: number; priority: Priority; notes?: string;
}
export interface OrderInput extends EnquiryInput {
  fromEnquiryId?: string; submit: boolean;
}

const initial = () => ({
  ...buildSeed(), session: { authed: false, userId: DEMO_USER_BY_ROLE.super_admin }, tick: 0, nextOrderNo: 31,
});

const nextCustomerId = (customers: Customer[]) => `c${Math.max(0, ...customers.map((c) => Number(c.id.slice(1)) || 0)) + 1}`;

function currentActor(s: State): (Actor & { user: User }) | null {
  const u = s.users.find((x) => x.id === s.session.userId);
  return u ? { id: u.id, name: u.name, role: u.role, user: u } : null;
}

/** Updates the records of an order so they agree with the stage that was just completed. */
function recordEffects(order: Order, fromStage: number, action: ActionKind, remarks?: string): Order {
  const o = { ...order };
  if (action === "reject" || action === "request_revision") {
    if (fromStage === 6) o.proposal = { ...o.proposal, status: action === "reject" ? "Rejected" : "Revision Requested" };
    if (fromStage === 11 && action === "reject") {
      o.procurement = { ...o.procurement, status: "In transit" };
      o.materialInspection = { ...o.materialInspection, status: "Not started", checklist: o.materialInspection.checklist.map((c) => ({ ...c, done: false })) };
    }
    if (fromStage === 13 && action === "reject") {
      // Rework: installation reopens and quality control starts again.
      o.quality = { ...o.quality, status: "Rework required", reworkNotes: remarks ?? "", checklist: o.quality.checklist.map((c) => ({ ...c, done: false })) };
      o.installation = { ...o.installation, status: "In progress", progress: Math.min(o.installation.progress, 90) };
    }
    return o;
  }
  if (action === "reassign") return o;
  switch (fromStage) {
    case 3: o.survey = { ...o.survey, status: "Submitted" }; break;
    case 4: o.feasibility = { ...o.feasibility, status: "Submitted", verdict: o.feasibility.verdict === "Pending" ? "Feasible" : o.feasibility.verdict }; break;
    case 5: o.proposal = { ...o.proposal, status: "Submitted" }; break;
    case 6: o.proposal = { ...o.proposal, status: "Approved" }; break;
    case 10: o.procurement = { ...o.procurement, status: "Delivered" }; break;
    case 11: o.materialInspection = { ...o.materialInspection, status: "Completed" }; break;
    case 12: o.installation = { ...o.installation, status: "Completed", progress: 100 }; break;
    case 13: o.quality = { ...o.quality, status: "Passed" }; break;
    case 14: o.commissioning = { ...o.commissioning, status: "Completed" }; break;
    case 15: o.commissioning = { ...o.commissioning, meterStatus: "Grid synced" }; break;
    case 17: o.handover = { ...o.handover, status: "Completed", checklist: o.handover.checklist.map((c) => ({ ...c, done: true })) }; break;
  }
  return o;
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const stamp = () => {
        const t = get().tick + 1;
        set({ tick: t });
        return stampAt(t);
      };
      const log = (orderId_: string | null, text: string, kind: string, remarks?: string): ActivityEntry => {
        const a = currentActor(get());
        return {
          id: `act-${get().tick}-${Math.random().toString(36).slice(2, 7)}`, orderId: orderId_, actorId: a?.id ?? "system", actorName: a?.name ?? "System",
          actorRole: a?.role ?? "super_admin", text, kind, at: stampAt(get().tick), remarks,
        };
      };
      const deny = (what: string): Result => ({ ok: false, error: `Your role cannot ${what}.` });

      return {
        ...initial(),
        hydrated: false,
        setHydrated: () => set({ hydrated: true }),
        reset: () => {
          const keep = get().session;
          const fresh = initial();
          const stillThere = fresh.users.some((u) => u.id === keep.userId);
          set({ ...fresh, session: { authed: keep.authed, userId: stillThere ? keep.userId : DEMO_USER_BY_ROLE.super_admin }, hydrated: true });
        },
        login: (userId) => {
          const u = get().users.find((x) => x.id === userId);
          if (!u) return { ok: false, error: "No account with that email." };
          if (!u.active) return { ok: false, error: "deactivated" };
          set({ session: { authed: true, userId } });
          return { ok: true };
        },
        loginAsRole: (role) => set({ session: { authed: true, userId: DEMO_USER_BY_ROLE[role] } }),
        logout: () => set({ session: { authed: false, userId: get().session.userId } }),
        switchRole: (role) => set({ session: { authed: true, userId: DEMO_USER_BY_ROLE[role] } }),

        runAction: (id, action, opts = {}) => {
          const s = get();
          const actor = currentActor(s);
          const order = s.orders.find((o) => o.id === id);
          if (!actor || !order) return { ok: false, code: "bad_target", error: "Order not found." };
          const overriding = actor.role === "super_admin" && action !== "reassign";
          if ((action === "mark_completed" || action === "approve") && !overriding) {
            const gate = stageGate(order, s.documents);
            if (gate) return { ok: false, code: "gate", error: gate };
          }
          const now = stampAt(s.tick + 1);
          const res = advanceOrder(order, action, actor, opts.remarks, {
            now, users: s.users.filter((u) => u.active), overrideReason: opts.overrideReason, targetStage: opts.targetStage,
            reassignToUserId: opts.reassignToUserId, idSeed: s.tick + 1, existingTasks: s.tasks.filter((t) => t.orderId === id),
          });
          if (!res.ok) return res;
          set({ tick: s.tick + 1 });
          const nextOrder = recordEffects(res.order, order.stage, action, opts.remarks);
          const slices = applyEffects({ orders: s.orders, tasks: s.tasks, notifications: s.notifications, activity: s.activity }, nextOrder, res.effects, now);
          set({ ...slices });
          return { ...res, order: nextOrder };
        },

        updateRecord: (id, key, patch, text) => {
          const s = get();
          const actor = currentActor(s);
          const order = s.orders.find((o) => o.id === id);
          if (!actor || !order) return { ok: false, error: "Order not found." };
          if (!canEditRecord(actor.role, key)) return deny(`edit ${key} records`);
          const entry = log(id, text, "record");
          set({ orders: s.orders.map((o) => (o.id === id ? patch(o) : o)), activity: [entry, ...s.activity] });
          stamp();
          return { ok: true };
        },

        setDocument: (id, docId, patch, text) => {
          const s = get();
          const actor = currentActor(s);
          if (!actor) return { ok: false, error: "Not signed in." };
          const uploadOnly = actor.role === "sales" && patch.status === "Uploaded" && !patch.rejectReason;
          if (!canEditRecord(actor.role, "documents") && !uploadOnly) return deny("verify or reject documents");
          const entry = log(id, text, "document", patch.rejectReason || undefined);
          set({
            documents: s.documents.map((d) => (d.id === docId ? { ...d, ...patch, updatedAt: stampAt(get().tick) } : d)),
            activity: [entry, ...s.activity],
          });
          stamp();
          return { ok: true };
        },
        addDocumentFiles: (id, docId, fileName) =>
          get().setDocument(id, docId, { status: "Uploaded", fileName, rejectReason: "" }, `Uploaded ${fileName}`),

        updateTaskStatus: (taskId, status) => {
          const s = get();
          const actor = currentActor(s);
          const t = s.tasks.find((x) => x.id === taskId);
          if (!actor || !t) return { ok: false, error: "Task not found." };
          if (actor.role !== "super_admin" && departmentRole(t.department) !== actor.role) return deny(`update ${t.department} tasks`);
          const entry = log(t.orderId, `Task "${t.title}" changed from ${t.status} to ${status}`, "task");
          set({
            tasks: s.tasks.map((x) => (x.id === taskId ? { ...x, status, completedAt: status === "Completed" ? stampAt(get().tick) : null } : x)),
            activity: [entry, ...s.activity],
          });
          stamp();
          return { ok: true };
        },
        reassignTask: (taskId, userId) => {
          const s = get();
          const actor = currentActor(s);
          const t = s.tasks.find((x) => x.id === taskId);
          const to = s.users.find((x) => x.id === userId);
          if (!actor || !t || !to) return { ok: false, error: "Task not found." };
          if (actor.role !== "super_admin" && departmentRole(t.department) !== actor.role) return deny(`reassign ${t.department} tasks`);
          const entry = log(t.orderId, `Task "${t.title}" reassigned to ${to.name}`, "reassign");
          set({ tasks: s.tasks.map((x) => (x.id === taskId ? { ...x, assigneeId: userId, status: x.status === "Not Started" ? "Assigned" : x.status } : x)), activity: [entry, ...s.activity] });
          stamp();
          return { ok: true };
        },

        createEnquiry: (input) => {
          const s = get();
          const actor = currentActor(s);
          if (!actor || (actor.role !== "sales" && actor.role !== "super_admin")) return deny("create enquiries");
          const now = stamp();
          const id = orderId(2026, s.nextOrderNo);
          const existing = s.customers.find((x) => x.name.toLowerCase() === input.customerName.trim().toLowerCase());
          const custId = existing?.id ?? nextCustomerId(s.customers);
          const customer: Customer = { id: custId, name: input.customerName.trim(), contact: input.contact.trim(), phone: input.phone.trim(), email: input.email.trim(), city: input.city.trim(), type: input.siteType };
          const order = newOrder({
            id, customerId: custId, customerName: input.customerName, site: input.site, city: input.city, siteType: input.siteType,
            capacityKw: input.capacityKw, priority: input.priority, assigneeId: actor.id, createdAt: MOCK_TODAY, stage: 1,
          });
          const task: Task = {
            id: `tsk-${s.tick}-enq`, orderId: id, stage: 1, title: "Qualify the enquiry and collect site details", department: "Sales", assigneeId: actor.id,
            status: "Assigned", priority: input.priority, dueDate: MOCK_TODAY, createdAt: now, completedAt: null,
          };
          const a: ActivityEntry = { ...log(id, "Created the customer enquiry", "create", input.notes), at: now };
          set({ customers: existing ? s.customers.map((x) => (x.id === custId ? customer : x)) : [customer, ...s.customers], orders: [order, ...s.orders], tasks: [task, ...s.tasks], activity: [a, ...s.activity], nextOrderNo: s.nextOrderNo + 1 });
          return { ok: true, orderId: id, message: `Enquiry ${id} created` };
        },

        createOrder: (input) => {
          const s = get();
          const actor = currentActor(s);
          if (!actor || (actor.role !== "sales" && actor.role !== "super_admin")) return deny("create orders");
          const snapshot = { customers: s.customers, orders: s.orders, tasks: s.tasks, notifications: s.notifications, activity: s.activity, nextOrderNo: s.nextOrderNo, tick: s.tick };
          const fail = (error: string): Result => { set(snapshot); return { ok: false, error }; };
          let id = input.fromEnquiryId;
          if (id) {
            const existing = s.orders.find((o) => o.id === id);
            if (!existing || existing.stage !== 1) return { ok: false, error: "That enquiry has already been turned into an order." };
          }
          if (!id) {
            const r = get().createEnquiry(input);
            if (!r.ok) return r;
            id = r.orderId!;
          } else {
            const ord = get().orders.find((o) => o.id === id)!;
            set({
              orders: get().orders.map((o) => o.id === id ? { ...o, customerName: input.customerName.trim(), site: input.site.trim(), city: input.city.trim(), siteType: input.siteType, capacityKw: input.capacityKw, priority: input.priority, value: Math.round(input.capacityKw * 52000) } : o),
              customers: get().customers.map((c) => c.id === ord.customerId ? { ...c, name: input.customerName.trim(), contact: input.contact.trim(), phone: input.phone.trim(), email: input.email.trim(), city: input.city.trim(), type: input.siteType } : c),
              activity: input.notes?.trim() ? [log(id, "Order details updated while converting the enquiry", "record", input.notes.trim()), ...get().activity] : get().activity,
            });
          }
          const asSales = actor.role === "super_admin" ? { overrideReason: "Created by Super Admin on behalf of Sales" } : {};
          const r1 = get().runAction(id, "mark_completed", asSales);
          if (!r1.ok) return fail(r1.error);
          // Now at stage 2: order is created. Optionally submit to Technical.
          if (input.submit) {
            const r2 = get().runAction(id, "mark_completed", asSales);
            if (!r2.ok) return { ok: false, error: `The order was saved as a draft, but it could not be submitted: ${r2.error}` };
            return { ok: true, orderId: id, message: `Order ${id} submitted. A site survey task was created for Technical.` };
          }
          return { ok: true, orderId: id, message: `Order ${id} saved as a draft at Order Creation.` };
        },

        addComment: (id, text) => {
          const s = get();
          const actor = currentActor(s);
          if (!actor) return { ok: false, error: "Not signed in." };
          if (!text.trim()) return { ok: false, error: "Write a comment first." };
          const c: CommentItem = { id: `cm-${s.tick}`, orderId: id, authorId: actor.id, authorName: actor.name, text: text.trim(), at: stamp(), internal: true };
          const a = log(id, "Added an internal comment", "comment", text.trim());
          set({ comments: [c, ...get().comments], activity: [a, ...get().activity] });
          return { ok: true };
        },

        addCustomer: (c) => {
          const s = get();
          const actor = currentActor(s);
          if (!actor || (actor.role !== "sales" && actor.role !== "super_admin")) return deny("add customers");
          if (s.customers.some((x) => x.name.toLowerCase() === c.name.trim().toLowerCase())) return { ok: false, error: "A customer with this name already exists." };
          const customer: Customer = { name: c.name.trim(), contact: c.contact.trim(), phone: c.phone.trim(), email: c.email.trim(), city: c.city.trim(), type: c.type, id: nextCustomerId(s.customers) };
          set({ customers: [customer, ...s.customers], activity: [log(null, `Added customer ${customer.name}`, "customer"), ...s.activity] });
          stamp();
          return { ok: true, message: `${customer.name} was added.` };
        },
        markRead: (id, read = true) => set({ notifications: get().notifications.map((n) => (n.id === id ? { ...n, read } : n)) }),
        markAllRead: (role) => set({ notifications: get().notifications.map((n) => (n.toRole === role ? { ...n, read: true } : n)) }),

        createUser: (u) => {
          const s = get();
          const actor = currentActor(s);
          if (actor?.role !== "super_admin") return deny("manage users");
          const id = `u${String(s.users.length + 1).padStart(2, "0")}`;
          const email = u.email || `${u.name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.test`;
          if (s.users.some((x) => x.email.toLowerCase() === email.toLowerCase())) return { ok: false, error: "Someone already uses that email." };
          const user: User = { ...u, id, email, phone: "+91 98000 00000" };
          set({ users: [...s.users, user], activity: [log(null, `Created user ${u.name} (${u.title})`, "user"), ...s.activity] });
          stamp();
          return { ok: true, message: `${u.name} was added.` };
        },
        updateUser: (id, rawPatch) => {
          const s = get();
          if (currentActor(s)?.role !== "super_admin") return deny("manage users");
          const target = s.users.find((x) => x.id === id);
          if (!target) return { ok: false, error: "User not found." };
          const { name, role, department, title, email, phone } = rawPatch;
          const patch: Partial<User> = { ...(name !== undefined && { name }), ...(role !== undefined && { role }), ...(department !== undefined && { department }), ...(title !== undefined && { title }), ...(email !== undefined && { email }), ...(phone !== undefined && { phone }) };
          if (patch.email && s.users.some((x) => x.id !== id && x.email.toLowerCase() === patch.email!.toLowerCase())) return { ok: false, error: "Another user already has that email." };
          if (id === s.session.userId && patch.role && patch.role !== "super_admin") return { ok: false, error: "You cannot remove your own Super Admin role." };
          set({ users: s.users.map((x) => (x.id === id ? { ...x, ...patch } : x)), activity: [log(null, `Updated user ${target?.name ?? id}`, "user"), ...s.activity] });
          stamp();
          return { ok: true };
        },
        toggleUserActive: (id) => {
          const s = get();
          if (currentActor(s)?.role !== "super_admin") return deny("manage users");
          const target = s.users.find((x) => x.id === id);
          if (!target) return { ok: false, error: "User not found." };
          if (id === s.session.userId) return { ok: false, error: "You cannot deactivate the account you are signed in with." };
          set({
            users: s.users.map((x) => (x.id === id ? { ...x, active: !x.active } : x)),
            activity: [log(null, `${target.active ? "Deactivated" : "Activated"} user ${target.name}`, "user"), ...s.activity],
          });
          stamp();
          return { ok: true, message: `${target.name} was ${target.active ? "deactivated" : "activated"}.` };
        },
        resetPassword: (id) => {
          const s = get();
          if (currentActor(s)?.role !== "super_admin") return deny("manage users");
          const target = s.users.find((x) => x.id === id);
          set({ activity: [log(null, `Mock password reset for ${target?.name ?? id}`, "user"), ...s.activity] });
          stamp();
          return { ok: true, message: "Password reset recorded. Nothing was sent. This is a prototype." };
        },
      };
    },
    {
      name: STORE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({
        users: s.users, customers: s.customers, orders: s.orders, tasks: s.tasks, documents: s.documents, notifications: s.notifications,
        activity: s.activity, comments: s.comments, session: s.session, tick: s.tick, nextOrderNo: s.nextOrderNo,
      }),
    },
  ),
);

