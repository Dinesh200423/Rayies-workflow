import type { ActivityEntry, NotificationItem, Order, Task } from "@/lib/types";
import type { Effects } from "./advance";

export interface Slices {
  orders: Order[];
  tasks: Task[];
  notifications: NotificationItem[];
  activity: ActivityEntry[];
}

/** Pure: apply the effects of one advanceOrder call to the collections. */
export function applyEffects(s: Slices, order: Order, fx: Effects, now: string): Slices {
  const tasks = s.tasks
    .filter((t) => !fx.closeTasks.some((c) => c.mode === "remove" && c.orderId === t.orderId && c.stage === t.stage && t.status !== "Completed"))
    .map((t) => {
      if (t.status !== "Completed" && fx.closeTasks.some((c) => c.mode === "complete" && c.orderId === t.orderId && c.stage === t.stage)) {
        return { ...t, status: "Completed" as const, completedAt: now };
      }
      const re = fx.reassignTasks.find((r) => r.orderId === t.orderId && r.stage === t.stage);
      if (re && t.status !== "Completed") return { ...t, assigneeId: re.assigneeId, status: t.status === "Not Started" ? ("Assigned" as const) : t.status };
      return t;
    });
  return {
    orders: s.orders.map((o) => (o.id === order.id ? order : o)),
    tasks: [...fx.newTasks, ...tasks],
    notifications: [...fx.notifications, ...s.notifications],
    activity: [...fx.activity, ...s.activity],
  };
}
