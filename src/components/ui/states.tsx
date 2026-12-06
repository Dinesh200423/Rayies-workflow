import { AlertCircle, Inbox } from "lucide-react";
import { cn } from "@/lib/cn";

export function EmptyState({ title, body, action, className }: { title: string; body?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong bg-surface px-6 py-10 text-center", className)}>
      <Inbox className="size-6 text-muted" aria-hidden />
      <p className="font-display text-base font-semibold">{title}</p>
      {body && <p className="max-w-md text-sm text-muted">{body}</p>}
      {action}
    </div>
  );
}
export function ErrorState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-lg border border-bad/40 bg-bad-soft px-6 py-8 text-center">
      <AlertCircle className="size-6 text-bad" aria-hidden />
      <p className="font-display text-base font-semibold text-bad">{title}</p>
      {body && <p className="max-w-md text-sm text-text">{body}</p>}
      {action}
    </div>
  );
}
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton h-4", className)} aria-hidden />;
}
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-6" role="status" aria-label="Loading">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      <Skeleton className="h-64" />
    </div>
  );
}
