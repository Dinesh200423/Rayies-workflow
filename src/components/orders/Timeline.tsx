import type { ActivityEntry } from "@/lib/types";
import { fmtDateTime } from "@/lib/format";
import { ROLE_LABEL } from "@/workflow/config";
import { EmptyState } from "@/components/ui/states";

export function Timeline({ entries, showOrder }: { entries: ActivityEntry[]; showOrder?: boolean }) {
  if (!entries.length) return <EmptyState title="No activity yet" body="Every change to this record will appear here with who did it and when." />;
  return (
    <ol className="relative flex flex-col" data-testid="timeline">
      {entries.map((a) => (
        <li key={a.id} className="relative flex gap-3 pb-5 pl-0 last:pb-0" data-kind={a.kind}>
          <span className="relative flex w-3 shrink-0 justify-center" aria-hidden>
            <span className="absolute inset-y-0 w-px bg-line" />
            <span className={`relative mt-1.5 size-2.5 rounded-full ${a.kind === "override" ? "bg-sun ring-2 ring-sun-soft" : "bg-signal"}`} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{a.text}{showOrder && a.orderId ? ` (${a.orderId})` : ""}</p>
            <p className="text-xs text-muted"><span>{a.actorName}</span>, {ROLE_LABEL[a.actorRole]} · <time dateTime={a.at}>{fmtDateTime(a.at)}</time></p>
            {a.remarks && <p className="mt-1 rounded-md bg-paper px-3 py-2 text-sm">{a.remarks}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
