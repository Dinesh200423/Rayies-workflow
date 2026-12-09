"use client";
import * as React from "react";
import { Panel } from "@/components/ui/panel";
import { TableWrap, Td, Th } from "@/components/ui/panel";
import { cn } from "@/lib/cn";

export interface LegendItem { label: string; color: string }
export interface ChartTable { head: string[]; rows: (string | number)[][] }

/** A chart with a plain-language takeaway, a legend, and a table view of the same numbers. */
export function ChartCard({ title, takeaway, legend, table, children, className }: {
  title: string; takeaway: string; legend?: LegendItem[]; table: ChartTable; children: React.ReactNode; className?: string;
}) {
  const [view, setView] = React.useState<"chart" | "table">("chart");
  const id = React.useId();
  return (
    <Panel
      title={title}
      className={cn("min-w-0", className)}
      action={
        <div role="group" aria-label={`${title} view`} className="inline-flex rounded-md border border-line-strong p-0.5">
          {(["chart", "table"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
              className={cn("min-h-11 rounded px-3 text-sm font-medium md:min-h-8", view === v ? "bg-ink-800 text-white" : "text-muted hover:bg-neutral-soft")}>
              {v === "chart" ? "Chart" : "Table"}
            </button>
          ))}
        </div>
      }
    >
      <p className="mb-3 text-sm text-muted" id={id}>{takeaway}</p>
      {legend && legend.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Legend">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-4 rounded-sm" style={{ background: l.color }} aria-hidden />{l.label}</li>
          ))}
        </ul>
      )}
      {view === "chart" ? (
        <div role="img" aria-labelledby={id} data-testid="chart">{children}</div>
      ) : (
        <TableWrap label={`${title}, table view`}>
          <thead><tr>{table.head.map((h) => <Th key={h}>{h}</Th>)}</tr></thead>
          <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j} className={j > 0 ? "tnum" : undefined}>{c}</Td>)}</tr>)}</tbody>
        </TableWrap>
      )}
    </Panel>
  );
}
