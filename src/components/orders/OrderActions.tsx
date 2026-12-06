"use client";
import * as React from "react";
import { AlertTriangle } from "lucide-react";
import type { ActionKind, Order } from "@/lib/types";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { availableActions } from "@/workflow/advance";
import { ACTION_LABEL, REMARKS_REQUIRED, STAGES, stageOf } from "@/workflow/config";
import { stageGate } from "@/workflow/gates";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Modal } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useDirty } from "@/components/records/shared";

/** The only place stage actions are offered. It reads the workflow config and the role; it contains no stage rules. */
export function OrderActions({ order, completeLabel, labels }: { order: Order; completeLabel?: string; labels?: Partial<Record<ActionKind, string>> }) {
  const L = { ...ACTION_LABEL, ...(completeLabel ? { mark_completed: completeLabel } : {}), ...labels };
  const user = useCurrentUser();
  const users = useStore((s) => s.users);
  const documents = useStore((s) => s.documents);
  const runAction = useStore((s) => s.runAction);
  const [pending, setPending] = React.useState<ActionKind | "skip" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [assignee, setAssignee] = React.useState("");
  const [target, setTarget] = React.useState(order.stage + 2);
  const unsaved = useDirty((s) => s.dirty);
  const isSuper = user.role === "super_admin";
  const actions = availableActions(order, user.role);
  const gate = stageGate(order, documents);
  const st = stageOf(order.stage);
  const pool = users.filter((u) => u.active && u.department === st.department && u.role !== "super_admin");

  React.useEffect(() => { setAssignee(pool[0]?.id ?? ""); setTarget(Math.min(order.stage + 2, STAGES.length)); }, [order.id, order.stage]); // eslint-disable-line react-hooks/exhaustive-deps

  if (order.status === "Closed" || order.status === "Cancelled") {
    return <p className="rounded-md bg-neutral-soft px-3 py-2 text-sm" data-testid="no-actions">This order is {order.status.toLowerCase()}. No stage actions are available.</p>;
  }
  if (!actions.length) {
    return <p className="rounded-md bg-neutral-soft px-3 py-2 text-sm" data-testid="no-actions">This stage belongs to {st.department}. You can view it, but only {st.department} can act on it.</p>;
  }

  const close = () => { setPending(null); setError(null); };
  const confirm = (text: string) => {
    if (!pending) return;
    const base = isSuper && pending !== "reassign" ? { overrideReason: text } : { remarks: text };
    const opts = pending === "skip"
      ? { overrideReason: text, targetStage: target }
      : pending === "reassign" ? { remarks: text, reassignToUserId: assignee }
      : REMARKS_REQUIRED.includes(pending) ? { remarks: text, ...(isSuper ? { overrideReason: text } : {}) } : base;
    const res = runAction(order.id, pending === "skip" ? "mark_completed" : pending, opts);
    if (!res.ok) { setError(res.error); return; }
    toast.success(pending === "skip" ? `Override recorded. Order moved to ${stageOf(target).name}.` : `${L[pending as ActionKind]} done for ${order.id}.`);
    close();
  };

  const needsText = pending && (REMARKS_REQUIRED.includes(pending as ActionKind) || pending === "skip" || (isSuper && pending !== "reassign"));
  const danger = pending === "reject" || pending === "skip";
  const label = pending === "skip" ? "Skip a stage (override)" : pending ? L[pending] : "";
  const canSkip = isSuper && order.stage < STAGES.length - 1;

  return (
    <div className="flex flex-col gap-3" data-testid="order-actions">
      {isSuper && (
        <p className="flex items-start gap-2 rounded-md bg-sun-soft px-3 py-2 text-sm text-sun-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          You are acting as Super Admin. Every action here is an override and needs a written reason that goes to the activity log.
        </p>
      )}
      {gate && (actions.includes("mark_completed") || actions.includes("approve")) && <p role="status" className="rounded-md bg-warn-soft px-3 py-2 text-sm text-warn" data-testid="gate-message">{isSuper ? "Checklist not complete" : "Blocked"}: {gate}{isSuper ? " You can still override." : ""}</p>}
      {unsaved && <p role="status" data-testid="unsaved-message" className="rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">You have unsaved changes on this page. Save them before completing the stage.</p>}
      <div className="flex flex-wrap gap-2">
        {actions.includes("approve")
          ? <Button onClick={() => setPending("approve")} disabled={(!!gate && !isSuper) || unsaved}>{L.approve}</Button>
          : actions.includes("mark_completed") && <Button onClick={() => setPending("mark_completed")} disabled={(!!gate && !isSuper) || unsaved}>{L.mark_completed}</Button>}
        {actions.includes("request_revision") && <Button variant="secondary" onClick={() => setPending("request_revision")}>{L.request_revision}</Button>}
        {actions.includes("reject") && <Button variant="secondary" className="text-bad" onClick={() => setPending("reject")}>{L.reject}</Button>}
        {actions.includes("reassign") && <Button variant="ghost" onClick={() => setPending("reassign")}>{L.reassign}</Button>}
        {canSkip && <Button variant="ghost" className="text-sun-ink" onClick={() => setPending("skip")}>Skip a stage</Button>}
      </div>

      {pending === "reassign" ? (
        <Modal open onOpenChange={(o) => !o && close()} title={`Reassign ${order.id}`} description={`Choose who in ${st.department} owns ${st.name}.`}>
          <ReassignForm users={pool} value={assignee} onChange={setAssignee} onSubmit={confirm} error={error} onCancel={close} />
        </Modal>
      ) : pending ? (
        <ConfirmDialog
          open onOpenChange={(o) => !o && close()}
          title={`${label}?`}
          description={
            pending === "skip"
              ? `Stages cannot normally be skipped. As Super Admin you can move ${order.id} straight to another stage.`
              : `${order.id} is at ${st.name}. ${pending === "mark_completed" || pending === "approve" ? `It will move to ${st.nextStage ? stageOf(st.nextStage).name : "the end"}.` : ""}`
          }
          confirmLabel={label} danger={danger} error={error}
          inputLabel={pending === "skip" ? "Override reason" : isSuper && !REMARKS_REQUIRED.includes(pending as ActionKind) ? "Override reason" : "Remarks"}
          inputRequired={!!needsText} inputPlaceholder="Why is this needed?"
          onConfirm={confirm}
        >
          {pending === "skip" && <SkipTarget order={order} value={target} onChange={setTarget} />}
        </ConfirmDialog>
      ) : null}
    </div>
  );
}

function ReassignForm({ users, value, onChange, onSubmit, error, onCancel }: { users: { id: string; name: string; title: string }[]; value: string; onChange: (v: string) => void; onSubmit: (t: string) => void; error: string | null; onCancel: () => void }) {
  const [text, setText] = React.useState("");
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); onSubmit(text); }}>
      <Field label="New owner" htmlFor="reassign-to">
        <Select id="reassign-to" value={value} onChange={(e) => onChange(e.target.value)}>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.title})</option>)}
        </Select>
      </Field>
      <Field label="Remarks (optional)" htmlFor="reassign-remarks"><Textarea id="reassign-remarks" value={text} onChange={(e) => setText(e.target.value)} /></Field>
      {error && <p role="alert" className="rounded-md bg-bad-soft p-3 text-sm font-medium text-bad">{error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!value}>Reassign</Button>
      </div>
    </form>
  );
}

/** Super Admin target picker, shown inside the skip dialog. */
export function SkipTarget({ order, value, onChange }: { order: Order; value: number; onChange: (n: number) => void }) {
  return (
    <Field label="Move to stage" htmlFor="skip-target">
      <Select id="skip-target" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {STAGES.filter((s) => s.id > order.stage + 1).map((s) => <option key={s.id} value={s.id}>{s.id}. {s.name}</option>)}
      </Select>
    </Field>
  );
}
