"use client";
import { PageHeader } from "@/components/ui/panel";
import { useCurrentUser } from "@/store/hooks";
import { ROLE_LABEL } from "@/workflow/config";
import { SalesDashboard } from "@/components/dashboards/SalesDashboard";
import { AdminDashboard } from "@/components/dashboards/AdminDashboard";
import { ExecutionDashboard } from "@/components/dashboards/ExecutionDashboard";
import { TechnicalDashboard } from "@/components/dashboards/TechnicalDashboard";

export default function DashboardPage() {
  const user = useCurrentUser();
  return (
    <>
      <PageHeader title="Dashboard" subtitle={`${ROLE_LABEL[user.role]} view. Good to see you, ${user.name.split(" ")[0]}.`} />
      {user.role === "sales" ? <SalesDashboard /> : user.role === "technical" ? <TechnicalDashboard /> : user.role === "admin" ? <AdminDashboard /> : user.role === "product_execution" ? <ExecutionDashboard /> : <p className="text-sm text-muted">This dashboard is being built.</p>}
    </>
  );
}
