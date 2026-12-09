"use client";
import * as React from "react";
import { Download, FileText } from "lucide-react";
import { useStore } from "@/store/useStore";
import { PageHeader, Panel, Stat, TableWrap, Td, Th } from "@/components/ui/panel";
import { Field, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { KpiRow } from "@/components/dashboards/parts";
import { toast } from "@/components/ui/toast";
import { EmployeeCard, InstallationCard, ProcurementCard, StageCard, StatusCard, VolumeCard, WorkloadCard } from "@/components/charts/ReportCharts";
import { NO_FILTER, byDepartment, filterOrders, kpis, tasksFor, type ReportFilter } from "@/lib/analytics";
import { DEPARTMENTS } from "@/workflow/config";
import type { Department, SiteType } from "@/lib/types";

const PERIODS = [{ v: 0, l: "All time" }, { v: 3, l: "Last 3 months" }, { v: 6, l: "Last 6 months" }, { v: 12, l: "Last 12 months" }];

export default function ReportsPage() {
  const orders = useStore((s) => s.orders);
  const tasks = useStore((s) => s.tasks);
  const users = useStore((s) => s.users);
  const [f, setF] = React.useState<ReportFilter>(NO_FILTER);
  const d = React.useMemo(() => {
    const os = filterOrders(orders, f);
    const ts = tasksFor(tasks, os);
    return { os, ts, k: kpis(os, ts), dept: byDepartment(os, ts) };
  }, [orders, tasks, f]);
  const filtered = f.months !== 0 || f.department !== "all" || f.siteType !== "all";
  const exportPreview = (what: string) => toast.success(`${what} export is a preview only. Nothing was downloaded.`);

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="How the business is doing. Pick a period or a team and every number and chart below follows it."
        actions={<>
          <Button variant="secondary" onClick={() => exportPreview("CSV")}><Download className="size-4" aria-hidden />Export CSV</Button>
          <Button variant="secondary" onClick={() => exportPreview("PDF")}><FileText className="size-4" aria-hidden />Export PDF</Button>
        </>}
      />
      <form className="mb-6 grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()} aria-label="Report filters">
        <Field label="Period" htmlFor="f-period">
          <Select id="f-period" value={f.months} onChange={(e) => setF({ ...f, months: Number(e.target.value) })}>{PERIODS.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}</Select>
        </Field>
        <Field label="Team holding the order" htmlFor="f-dept">
          <Select id="f-dept" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value as Department | "all" })}><option value="all">All teams</option>{DEPARTMENTS.map((x) => <option key={x}>{x}</option>)}</Select>
        </Field>
        <Field label="Site type" htmlFor="f-site">
          <Select id="f-site" value={f.siteType} onChange={(e) => setF({ ...f, siteType: e.target.value as SiteType | "all" })}><option value="all">All site types</option>{(["Residential", "Commercial", "Industrial"] as const).map((x) => <option key={x}>{x}</option>)}</Select>
        </Field>
        <div className="flex items-end"><Button variant="ghost" onClick={() => setF(NO_FILTER)} disabled={!filtered}>Clear filters</Button></div>
      </form>

      <KpiRow>
        <Stat label="Total orders" value={d.k.total} note={`${d.k.active} still open`} />
        <Stat label="Completed" value={d.k.completed} tone="ok" note="Handed over to the customer" />
        <Stat label="Delayed" value={d.k.delayed} tone={d.k.delayed ? "bad" : undefined} note="Open and past the target date" />
        <Stat label="Average time to complete" value={d.k.avgDays === null ? "Not yet" : `${d.k.avgDays} days`} note="From order start to handover" />
      </KpiRow>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="lg:col-span-2"><StageCard orders={d.os} /></div>
        <VolumeCard orders={d.os} />
        <WorkloadCard orders={d.os} tasks={d.ts} />
        <StatusCard orders={d.os} />
        <EmployeeCard tasks={d.ts} users={users} />
        <ProcurementCard orders={d.os} />
        <InstallationCard orders={d.os} />
        <div className="lg:col-span-2">
          <Panel title="Team performance" bodyClass="p-0">
            <TableWrap label="Team performance">
              <thead><tr><Th>Team</Th><Th>Open orders</Th><Th>Open tasks</Th><Th>Overdue</Th><Th>Completed tasks</Th><Th>Finished on time</Th></tr></thead>
              <tbody>
                {d.dept.map((r) => (
                  <tr key={r.department}>
                    <Td className="font-medium">{r.department}</Td><Td className="tnum">{r.orders}</Td><Td className="tnum">{r.open}</Td>
                    <Td className={`tnum ${r.overdue ? "font-semibold text-bad" : ""}`}>{r.overdue}</Td><Td className="tnum">{r.completed}</Td>
                    <Td className="tnum">{r.onTimePct === null ? "No data" : `${r.onTimePct}%`}</Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </Panel>
        </div>
      </div>
    </>
  );
}
