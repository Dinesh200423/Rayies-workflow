"use client";
import { PageHeader } from "@/components/ui/panel";
import { useCurrentUser } from "@/store/hooks";
import { ROLE_LABEL } from "@/workflow/config";
import { SalesDashboard } from "@/components/dashboards/SalesDashboard";
import { AdminDashboard } from "@/components/dashboards/AdminDashboard";
import { ExecutionDashboard } from "@/components/dashboards/ExecutionDashboard";
import { TechnicalDashboard } from "@/components/dashboards/TechnicalDashboard";
import { SuperAdminDashboard } from "@/components/dashboards/SuperAdminDashboard";
import { GettingStarted, NextStepCard } from "@/components/guide/NextStep";

export default function DashboardPage() {
  const user = useCurrentUser();
  return (
    <>
      <PageHeader title="Dashboard" subtitle={`${ROLE_LABEL[user.role]} view. Good to see you, ${user.name.split(" ")[0]}.`} />
      <div className="mb-6 flex flex-col gap-5">
        <GettingStarted />
        <NextStepCard />
      </div>
      {user.role === "sales" ? <SalesDashboard /> : user.role === "technical" ? <TechnicalDashboard /> : user.role === "admin" ? <AdminDashboard /> : user.role === "product_execution" ? <ExecutionDashboard /> : <SuperAdminDashboard />}
    </>
  );
}
