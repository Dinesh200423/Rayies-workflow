import type {
  ActivityEntry, CommentItem, Customer, DocumentItem, NotificationItem, Order, Priority, SiteType, Task, User,
} from "@/lib/types";
import { MOCK_TODAY, addDays, isOverdue } from "@/config/mockClock";
import { orderId } from "@/config/brand";
import { advanceOrder } from "@/workflow/advance";
import { applyEffects, type Slices } from "@/workflow/apply";
import { stageOf } from "@/workflow/config";
import { newOrder, recordsForStage } from "./factory";
import { DEMO_USER_BY_ROLE, SEED_EXTRA_CUSTOMERS, SEED_USERS } from "./users";

export interface SeedData {
  users: User[];
  customers: Customer[];
  orders: Order[];
  tasks: Task[];
  documents: DocumentItem[];
  notifications: NotificationItem[];
  activity: ActivityEntry[];
  comments: CommentItem[];
}

function hash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
  return h;
}

// name, type, city, kW, final stage. Older orders are further along.
type Row = [string, SiteType, string, number, number];
const ROWS: Row[] = [
  ["Mehta Residence", "Residential", "Pune", 5, 18],
  ["Orchid Heights Society", "Residential", "Pune", 20, 18],
  ["Sundaram Textiles", "Industrial", "Coimbatore", 30, 17],
  ["Lotus Dental Clinic", "Commercial", "Bengaluru", 8, 16],
  ["Patil Cold Storage", "Industrial", "Nashik", 40, 15],
  ["Greenleaf Public School", "Commercial", "Mysuru", 18, 14],
  ["Hari Om Rice Mill", "Industrial", "Indore", 35, 14],
  ["Bhatt Family Home", "Residential", "Ahmedabad", 6, 13],
  ["Skyline Business Park", "Commercial", "Hyderabad", 60, 12],
  ["Nair Enterprises Warehouse", "Industrial", "Kochi", 28, 12],
  ["Saraswati Hospital", "Commercial", "Surat", 45, 11],
  ["Kapoor Villa", "Residential", "Pune", 7, 10],
  ["Apex Auto Components", "Industrial", "Pune", 25, 10],
  ["Rao Residency", "Residential", "Bengaluru", 4, 10],
  ["Sunrise Dairy", "Industrial", "Nashik", 22, 9],
  ["Joshi Villa", "Residential", "Mysuru", 5, 9],
  ["Lakeview Residents Welfare Society", "Residential", "Hyderabad", 15, 8],
  ["Daya Hardware Mart", "Commercial", "Kochi", 12, 8],
  ["Menon Clinic and Labs", "Commercial", "Kochi", 10, 7],
  ["Vasant Steel Works", "Industrial", "Surat", 50, 6],
  ["Gupta Residence", "Residential", "Indore", 6, 6],
  ["Harbour Logistics Yard", "Industrial", "Kochi", 38, 5],
  ["Iyer Bungalow", "Residential", "Coimbatore", 8, 5],
  ["Bright Pack Industries", "Industrial", "Ahmedabad", 10, 4],
  ["Silver Oak Apartments", "Residential", "Bengaluru", 24, 4],
  ["Chandra Bakery Chain", "Commercial", "Hyderabad", 14, 3],
  ["Reddy Farmhouse", "Residential", "Hyderabad", 9, 3],
  ["Metro Fitness Club", "Commercial", "Pune", 16, 2],
  ["Deshmukh Home", "Residential", "Nashik", 5, 1],
  ["Tulip Garden Hotel", "Commercial", "Mysuru", 32, 1],
];
const STREETS = ["Lake Road", "Station Road", "Market Street", "Temple Street", "Ring Road", "Park Avenue", "Canal Road", "Hill View Lane"];
const CONTACTS = ["Rajesh Mehta", "Sunita Kulkarni", "Prakash Sundaram", "Dr. Leela Nambiar", "Ganesh Patil", "Mrs. Radhika Rao", "Hari Prasad", "Kiran Bhatt", "Aditya Bansal", "Biju Nair", "Dr. Farida Khan", "Neelam Kapoor", "Rakesh Apte", "Vimala Rao", "Sandeep Sharma"];
const PRIORITIES: Priority[] = ["Medium", "Low", "High", "Medium", "Urgent", "Medium", "High", "Low"];

const durations = (i: number, s: number) => 6 + (hash(`${i}-${s}`) % 5);

export function buildSeed(): SeedData {
  const users = SEED_USERS.map((u) => ({ ...u }));
  const salesPool = users.filter((u) => u.role === "sales" && u.active);
  const customers: Customer[] = [];
  let slices: Slices = { orders: [], tasks: [], notifications: [], activity: [] };
  const documents: DocumentItem[] = [];
  const comments: CommentItem[] = [];
  let seq = 1;

  ROWS.forEach(([name, siteType, city, kw, finalStage], idx) => {
    const i = idx + 1;
    const custId = `c${String(i).padStart(3, "0")}`;
    const id = orderId(2026, i);
    const contact = CONTACTS[idx % CONTACTS.length];
    customers.push({
      id: custId, name, contact, phone: `+91 98${String(20000000 + hash(name) % 9999999)}`.slice(0, 16),
      email: `${contact.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "")}@mail.example`, city, type: siteType,
    });

    const wantsRevision = i === 22;
    // Order 22 went to stage 6 first, then was sent back.
    const path = wantsRevision ? 6 : finalStage;
    let total = 0;
    for (let s = 1; s < path; s++) total += durations(i, s);
    if (wantsRevision) total += 2;
    const k = 1 + (hash(`k${i}`) % 12);
    const start = addDays(MOCK_TODAY, -(total + k));
    const sales = salesPool[hash(id) % salesPool.length];

    let order = newOrder({
      id, customerId: custId, customerName: name, site: `${10 + (hash(id) % 80)} ${STREETS[idx % STREETS.length]}`, city, siteType, capacityKw: kw,
      priority: PRIORITIES[hash(id + "p") % PRIORITIES.length], assigneeId: sales.id, createdAt: start, stage: 1,
    });
    if (i === 13) order = { ...order, priority: "High" };
    const t0 = `${start}T09:30:00`;
    slices = {
      ...slices,
      orders: [...slices.orders, order],
      tasks: [...slices.tasks, {
        id: `tsk-seed-${seq++}`, orderId: id, stage: 1, title: "Qualify the enquiry and collect site details", department: "Sales",
        assigneeId: sales.id, status: "Assigned", priority: order.priority, dueDate: addDays(start, 3), createdAt: t0, completedAt: null,
      }],
      notifications: slices.notifications,
      activity: [{ id: `act-seed-${seq++}`, orderId: id, actorId: sales.id, actorName: sales.name, actorRole: "sales", text: "Created the customer enquiry", kind: "create", at: t0 }, ...slices.activity],
    };

    let cursor = start;
    for (let s = 1; s < path; s++) {
      cursor = addDays(cursor, durations(i, s));
      const now = `${cursor}T${String(10 + (s % 6)).padStart(2, "0")}:15:00`;
      const st = stageOf(s);
      const cur = slices.orders.find((o) => o.id === id)!;
      const actor = users.find((u) => u.id === cur.assigneeId && (st.allowedRoles as string[]).includes(u.role))
        ?? users.find((u) => u.id === DEMO_USER_BY_ROLE[st.allowedRoles[0]])!;
      const res = advanceOrder(cur, "mark_completed", { id: actor.id, name: actor.name, role: actor.role }, undefined, { now, users, idSeed: i * 1000 + s, existingTasks: slices.tasks.filter((t) => t.orderId === id) });
      if (!res.ok) throw new Error(`Seed replay failed for ${id} at stage ${s}: ${res.error}`);
      slices = applyEffects(slices, res.order, res.effects, now);
    }
    if (wantsRevision) {
      const now = `${addDays(cursor, 2)}T11:40:00`;
      const cur = slices.orders.find((o) => o.id === id)!;
      const sa = users.find((u) => u.id === cur.assigneeId) ?? sales;
      const res = advanceOrder(cur, "request_revision", { id: sa.id, name: sa.name, role: "sales" }, "Customer asked for a battery backup option in the proposal.", { now, users, idSeed: i * 1000 + 99 });
      if (!res.ok) throw new Error(res.error);
      slices = applyEffects(slices, res.order, res.effects, now);
    }

    // Make records agree with the stage.
    const cur = slices.orders.find((o) => o.id === id)!;
    const rec = recordsForStage(cur, hash(id), start);
    let finalOrder = rec.order;
    if (wantsRevision) finalOrder = { ...finalOrder, proposal: { ...finalOrder.proposal, status: "Revision Requested", customerRemarks: "Customer asked for a battery backup option." } };
    if (finalStage === 8 && i === 17) finalOrder = { ...finalOrder, blockers: ["Signed proposal scan was rejected and needs a re-upload"] };
    slices = { ...slices, orders: slices.orders.map((o) => (o.id === id ? finalOrder : o)) };
    documents.push(...rec.documents);

    if (finalStage >= 5 && i % 3 === 0) {
      const tech = users.find((u) => u.role === "technical")!;
      comments.push(
        { id: `cm-${id}-1`, orderId: id, authorId: sales.id, authorName: sales.name, text: "Customer prefers morning site visits and wants updates on WhatsApp.", at: `${addDays(start, 2)}T16:05:00`, internal: true },
        { id: `cm-${id}-2`, orderId: id, authorId: tech.id, authorName: tech.name, text: "Water tank shadow is accounted for in the layout.", at: `${addDays(start, 12)}T12:20:00`, internal: true },
      );
    }
  });

  // Current tasks: realistic statuses, overdue where the due date has passed.
  const tasks = slices.tasks.map((t) => {
    if (t.status === "Completed" || t.status === "Revision Required") {
      return t.status === "Revision Required" && isOverdue(t.dueDate) ? { ...t, status: "Overdue" as const } : t;
    }
    if (isOverdue(t.dueDate)) return { ...t, status: "Overdue" as const };
    const pool: Task["status"][] = ["Assigned", "In Progress", "Not Started", "In Progress", "Waiting for Approval"];
    const pick = pool[hash(t.id) % pool.length];
    return { ...t, status: t.assigneeId ? pick : ("Not Started" as const) };
  });

  // Blockers and notifications.
  const orders = slices.orders.map((o) => {
    const overdue = tasks.filter((t) => t.orderId === o.id && t.status === "Overdue");
    const blockers = [...o.blockers, ...overdue.map((t) => `Overdue task: ${t.title}`)];
    return { ...o, blockers };
  });
  const notifications: NotificationItem[] = slices.notifications.map((n) => ({
    ...n, read: n.createdAt.slice(0, 10) < addDays(MOCK_TODAY, -2),
  }));
  let nseq = 1;
  for (const t of tasks.filter((x) => x.status === "Overdue")) {
    const role = ({ Sales: "sales", Technical: "technical", Admin: "admin", "Product Execution": "product_execution" } as const)[t.department];
    notifications.unshift({
      id: `ntf-sample-${nseq++}`, toRole: role, title: `Overdue: ${t.title}`, body: `${t.orderId} was due on ${t.dueDate}. Sample alert, nothing was sent.`,
      orderId: t.orderId, taskId: t.id, kind: "overdue", createdAt: `${MOCK_TODAY}T08:00:00`, read: false, sample: true,
    });
    notifications.unshift({
      id: `ntf-sample-${nseq++}`, toRole: "super_admin", title: `Overdue: ${t.title}`, body: `${t.orderId} in ${t.department} is past its due date. Sample alert.`,
      orderId: t.orderId, taskId: t.id, kind: "overdue", createdAt: `${MOCK_TODAY}T08:00:00`, read: nseq % 3 === 0, sample: true,
    });
  }
  for (const o of orders.filter((x) => x.stage === 11 || x.stage === 9)) {
    notifications.unshift({
      id: `ntf-sample-${nseq++}`, toRole: o.stage === 9 ? "admin" : "product_execution", title: "Reminder: update the status today",
      body: `${o.id} · ${o.customerName}. Sample reminder, nothing was sent.`, orderId: o.id, taskId: null, kind: "reminder",
      createdAt: `${MOCK_TODAY}T08:30:00`, read: false, sample: true,
    });
  }

  return {
    users, customers: [...customers, ...SEED_EXTRA_CUSTOMERS], orders, tasks, documents, notifications,
    activity: slices.activity.sort((a, b) => (a.at < b.at ? 1 : -1)), comments,
  };
}
