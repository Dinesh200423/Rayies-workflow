import type { Order, Task, User } from "./types";
import { stageOf } from "@/workflow/config";

export const stageLabel = (o: Pick<Order, "stage">) => `${o.stage}. ${stageOf(o.stage).name}`;
export const ownerDept = (o: Pick<Order, "stage" | "status">) => (o.status === "Closed" ? "After-sales" : stageOf(o.stage).department);
export const isOpenTask = (t: Task) => t.status !== "Completed";
export const userName = (users: User[], id: string | null) => users.find((u) => u.id === id)?.name ?? "Unassigned";
export const isFinished = (o: Pick<Order, "status">) => o.status === "Closed" || o.status === "Cancelled";
