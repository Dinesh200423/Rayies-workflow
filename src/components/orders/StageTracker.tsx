import { Check } from "lucide-react";
import { STAGES } from "@/workflow/config";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/cn";

/** The 18 stages drawn as a strip of solar-panel cells: done = blue with a tick, current = amber, upcoming = outline. */
export function StageTracker({ order }: { order: Pick<Order, "stage" | "status"> }) {
  const closed = order.status === "Closed";
  return (
    <ol aria-label="Order stages" className="grid grid-cols-6 gap-1 sm:grid-cols-9 sm:gap-1.5">
      {STAGES.map((s) => {
        const done = closed ? true : s.id < order.stage;
        const current = !closed && s.id === order.stage;
        const state = current ? "Current stage" : done ? "Completed" : "Upcoming";
        return (
          <li
            key={s.id}
            data-stage={s.id}
            data-state={current ? "current" : done ? "done" : "upcoming"}
            aria-current={current ? "step" : undefined}
            className={cn(
              "relative flex min-h-12 flex-col justify-between rounded-[5px] border p-1 text-[11px] leading-tight sm:min-h-[72px] sm:p-1.5",
              done && "border-signal bg-signal text-white",
              current && "border-sun bg-sun text-ink-950 shadow-[0_0_0_3px_rgba(242,165,22,0.3)]",
              !done && !current && "border-line-strong bg-surface text-muted",
            )}
          >
            <span className="flex items-center justify-between">
              <span className="tnum font-display text-base font-bold">{s.id}</span>
              {done && <Check className="size-3.5" aria-hidden />}
              {current && <span className="hidden rounded-sm bg-ink-950 px-1 text-[10px] font-bold text-white sm:inline">Now</span>}
            </span>
            <span className="hidden font-medium sm:block">{s.short}</span>
            <span className="sr-only">{s.name}: {state}</span>
          </li>
        );
      })}
    </ol>
  );
}
