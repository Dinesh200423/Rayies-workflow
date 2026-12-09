"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { PageHeader, Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { Tabs, TabList, Tab, TabPanel } from "@/components/ui/tabs";
import { StageBrief } from "@/components/guide/NextStep";
import { StageTracker } from "@/components/orders/StageTracker";
import { OrderActions } from "@/components/orders/OrderActions";
import * as T from "@/components/orders/OrderTabs";
import { progressPct } from "@/workflow/advance";
import { stageOf } from "@/workflow/config";
import { ownerDept, userName } from "@/lib/selectors";
import { fmtKw } from "@/lib/format";

const TABS = [
  ["overview", "Overview"], ["customer", "Customer"], ["technical", "Technical Assessment"], ["proposal", "Proposal and Approval"],
  ["documentation", "Documentation"], ["procurement", "Procurement"], ["installation", "Installation"],
  ["inspection", "Inspection and Commissioning"], ["handover", "Handover"], ["history", "Activity History"],
] as const;

function Detail() {
  const params = useSearchParams();
  const id = params.get("id");
  const order = useStore((s) => s.orders.find((o) => o.id === id));
  const users = useStore((s) => s.users);
  const wanted = params.get("tab");
  const initialTab = TABS.some(([v]) => v === wanted) ? wanted! : "overview";
  const [tab, setTab] = React.useState(initialTab);
  React.useEffect(() => { setTab(initialTab); }, [initialTab, id]);

  const role = useCurrentUser().role;
  if (order && role === "product_execution" && !order.peAvailable) return <AccessDenied />;
  if (!order) {
    return (
      <>
        <PageHeader title="Order not found" />
        <EmptyState title="We could not find that order" body="The order ID in the link does not exist in this demo. It may have been removed by a data reset." action={<Link className="touch inline-flex items-center text-sm font-medium text-signal underline" href="/orders">Back to orders</Link>} />
      </>
    );
  }
  const pct = progressPct(order);
  const st = stageOf(order.stage);
  return (
    <>
      <PageHeader
        title={`${order.id} · ${order.customerName}`}
        subtitle={`${fmtKw(order.capacityKw)} ${order.siteType.toLowerCase()} system at ${order.site}, ${order.city}`}
        actions={<><StatusBadge status={order.status} /><StatusBadge status={order.priority} /></>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel bodyClass="p-4"><p className="text-sm text-muted">Overall progress</p><p className="tnum font-display text-3xl font-semibold" data-testid="progress-pct">{pct}%</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Overall progress"><div className="h-full bg-signal" style={{ width: `${pct}%` }} /></div></Panel>
        <Panel bodyClass="p-4"><p className="text-sm text-muted">Current stage</p><p className="font-display text-lg font-semibold" data-testid="current-stage">{order.stage}. {st.name}</p></Panel>
        <Panel bodyClass="p-4"><p className="text-sm text-muted">Pending department</p><p className="font-display text-lg font-semibold" data-testid="pending-dept">{ownerDept(order)}</p></Panel>
        <Panel bodyClass="p-4"><p className="text-sm text-muted">Assigned to</p><p className="font-display text-lg font-semibold" data-testid="assignee">{userName(users, order.assigneeId)}</p></Panel>
      </div>
      <StageBrief orderStage={order.stage} orderStatus={order.status} assignee={userName(users, order.assigneeId)} orderId={order.id} />
      <Panel title="Stage progress" className="mb-5"><StageTracker order={order} /></Panel>
      <Panel title="Actions for this stage" className="mb-5"><OrderActions order={order} /></Panel>
      <Tabs value={tab} onValueChange={setTab}>
        <TabList label="Order sections">{TABS.map(([v, l]) => <Tab key={v} value={v}>{l}</Tab>)}</TabList>
        <TabPanel value="overview"><T.OverviewTab order={order} /></TabPanel>
        <TabPanel value="customer"><T.CustomerTab order={order} /></TabPanel>
        <TabPanel value="technical"><T.TechnicalTab order={order} /></TabPanel>
        <TabPanel value="proposal"><T.ProposalTab order={order} /></TabPanel>
        <TabPanel value="documentation"><T.DocumentationTab order={order} /></TabPanel>
        <TabPanel value="procurement"><T.ProcurementTab order={order} /></TabPanel>
        <TabPanel value="installation"><T.InstallationTab order={order} /></TabPanel>
        <TabPanel value="inspection"><T.InspectionTab order={order} /></TabPanel>
        <TabPanel value="handover"><T.HandoverTab order={order} /></TabPanel>
        <TabPanel value="history"><T.HistoryTab order={order} /></TabPanel>
      </Tabs>
    </>
  );
}

export default function Page() {
  return <React.Suspense fallback={null}><Detail /></React.Suspense>;
}
