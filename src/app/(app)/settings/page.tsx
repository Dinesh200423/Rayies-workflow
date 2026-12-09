"use client";
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { PageHeader, Panel, KV } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useTips } from "@/components/guide/tips";
import { BRAND } from "@/config/brand";
import { ROLE_LABEL } from "@/workflow/config";

export default function SettingsPage() {
  const user = useCurrentUser();
  const reset = useStore((s) => s.reset);
  const orderCount = useStore((s) => s.orders.length);
  const taskCount = useStore((s) => s.tasks.length);
  const userCount = useStore((s) => s.users.length);
  const { loaded, hidden, load, hide, showAgain } = useTips();
  React.useEffect(() => load(), [load]);
  const [confirm, setConfirm] = React.useState(false);
  const tipsHidden = loaded && hidden.includes(user.role);
  return (
    <>
      <PageHeader title="Settings" subtitle="Your account, how much help you see, and the demo data." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Your account">
          <dl className="divide-y divide-line">
            <KV label="Name">{user.name}</KV><KV label="Email">{user.email}</KV><KV label="Role">{ROLE_LABEL[user.role]}</KV><KV label="Team">{user.department}</KV><KV label="Job title">{user.title}</KV>
          </dl>
          <p className="mt-3 text-xs text-muted">To switch to another role for the demo, use Demo role at the top of the screen.</p>
        </Panel>
        <Panel title="Help on screen">
          <p className="text-sm">Dashboards show a short getting-started card with the first steps for your role.</p>
          <p className="mt-2 text-sm" aria-live="polite">{tipsHidden ? "The card is hidden for this role." : "The card is showing for this role."}</p>
          <div className="mt-3"><Button variant="secondary" onClick={() => { if (tipsHidden) { showAgain(); toast.success("Getting-started tips are back on every dashboard."); } else { hide(user.role); toast.success("Tips are hidden for this role."); } }}>{tipsHidden ? "Show tips again" : "Hide tips for this role"}</Button></div>
        </Panel>
        <Panel title="Demo data" className="lg:col-span-2">
          <p className="text-sm">Everything you do here is saved in this browser only. There is no server. The demo holds {orderCount} orders, {taskCount} tasks and {userCount} users.</p>
          <p className="mt-2 text-sm">Reset puts back the original sample orders, tasks, notifications and history. Anything you created is removed.</p>
          <div className="mt-3"><Button variant="danger" onClick={() => setConfirm(true)}><RotateCcw className="size-4" aria-hidden />Reset demo data</Button></div>
        </Panel>
        <Panel title="About this prototype" className="lg:col-span-2">
          <p className="text-sm">{BRAND.name} is a preview of how a solar installation team could run every order in one place. {BRAND.tagline} It uses sample data only. No email, SMS, payment or government portal is connected, and nothing leaves your browser.</p>
        </Panel>
      </div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} danger title="Reset demo data?" description="This restores the original sample orders, tasks and history. Anything you created in this demo is removed." confirmLabel="Reset demo data"
        onConfirm={() => { reset(); setConfirm(false); toast.success("Demo data was reset to the sample set."); }} />
    </>
  );
}
