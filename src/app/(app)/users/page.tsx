"use client";
import * as React from "react";
import * as DM from "@radix-ui/react-dropdown-menu";
import { History, KeyRound, MoreHorizontal, Pencil, Plus, Search, UserCheck, UserX } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import type { Role, User } from "@/lib/types";
import { PageHeader, TableWrap, Td, Th } from "@/components/ui/panel";
import { Field, Input, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog, Modal } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { Timeline } from "@/components/orders/Timeline";
import { toast } from "@/components/ui/toast";
import { ROLES, ROLE_DEPARTMENT, ROLE_LABEL } from "@/workflow/config";
import { cn } from "@/lib/cn";

const SIZE = 10;
const ITEM = "flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm outline-none data-[highlighted]:bg-paper";
const TITLES: Record<Role, string[]> = {
  super_admin: ["Operations Head"],
  sales: ["Sales Manager", "Sales Executive"],
  technical: ["Lead Engineer", "Site Engineer", "Design Engineer"],
  admin: ["Admin Manager", "Documentation Officer"],
  product_execution: ["Procurement Executive", "Installation Executive", "Quality Inspector"],
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormValue { name: string; email: string; role: Role; title: string; phone: string }
const blank: FormValue = { name: "", email: "", role: "sales", title: "Sales Executive", phone: "" };

function UserForm({ open, onOpenChange, editing }: { open: boolean; onOpenChange: (o: boolean) => void; editing: User | null }) {
  const users = useStore((s) => s.users);
  const createUser = useStore((s) => s.createUser);
  const updateUser = useStore((s) => s.updateUser);
  const me = useCurrentUser();
  const [v, setV] = React.useState<FormValue>(blank);
  const [err, setErr] = React.useState<Partial<Record<keyof FormValue | "form", string>>>({});
  React.useEffect(() => {
    if (open) { setV(editing ? { name: editing.name, email: editing.email, role: editing.role, title: editing.title, phone: editing.phone } : blank); setErr({}); }
  }, [open, editing]);
  const setRole = (role: Role) => setV((x) => ({ ...x, role, title: TITLES[role].includes(x.title) ? x.title : TITLES[role][0] }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof err = {};
    if (v.name.trim().length < 2) next.name = "Enter the person's full name.";
    if (!EMAIL.test(v.email.trim())) next.email = "Enter an email like name@company.com.";
    else if (users.some((u) => u.id !== editing?.id && u.email.toLowerCase() === v.email.trim().toLowerCase())) next.email = "Someone already uses this email.";
    setErr(next);
    if (Object.keys(next).length) return;
    const base = { name: v.name.trim(), email: v.email.trim(), role: v.role, department: ROLE_DEPARTMENT[v.role], title: v.title };
    const r = editing ? updateUser(editing.id, { ...base, phone: v.phone.trim() || editing.phone }) : createUser({ ...base, active: true });
    if (!r.ok) { setErr({ form: r.error }); return; }
    toast.success(editing ? `${base.name} was updated.` : `${base.name} was added as ${ROLE_LABEL[v.role]}.`);
    onOpenChange(false);
  };
  const selfRole = !!editing && editing.id === me.id;
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={editing ? "Edit user" : "Add a user"} description={editing ? undefined : "The role decides which screens this person can open. The team follows the role."}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Full name" htmlFor="u-name" error={err.name}><Input id="u-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} aria-invalid={!!err.name} autoComplete="off" /></Field>
        <Field label="Email" htmlFor="u-email" error={err.email}><Input id="u-email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} aria-invalid={!!err.email} autoComplete="off" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Role" htmlFor="u-role" hint={selfRole ? "You cannot change your own role." : `Team: ${ROLE_DEPARTMENT[v.role]}`}>
            <Select id="u-role" value={v.role} disabled={selfRole} onChange={(e) => setRole(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select>
          </Field>
          <Field label="Job title" htmlFor="u-title"><Select id="u-title" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })}>{TITLES[v.role].map((t) => <option key={t}>{t}</option>)}</Select></Field>
        </div>
        {editing && <Field label="Phone" htmlFor="u-phone"><Input id="u-phone" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>}
        {err.form && <p role="alert" className="rounded-md bg-bad-soft p-3 text-sm font-medium text-bad">{err.form}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit">{editing ? "Save changes" : "Add user"}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function UsersPage() {
  const me = useCurrentUser();
  const users = useStore((s) => s.users);
  const tasks = useStore((s) => s.tasks);
  const activity = useStore((s) => s.activity);
  const toggle = useStore((s) => s.toggleUserActive);
  const resetPassword = useStore((s) => s.resetPassword);
  const [q, setQ] = React.useState("");
  const [role, setRole] = React.useState("all");
  const [state, setState] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [form, setForm] = React.useState<{ open: boolean; user: User | null }>({ open: false, user: null });
  const [toggling, setToggling] = React.useState<User | null>(null);
  const [resetting, setResetting] = React.useState<User | null>(null);
  const [viewing, setViewing] = React.useState<User | null>(null);

  const shown = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return users.filter((u) => (role === "all" || u.role === role) && (state === "all" || (state === "active") === u.active) && (!term || `${u.name} ${u.email} ${u.title}`.toLowerCase().includes(term)));
  }, [users, q, role, state]);
  React.useEffect(() => setPage(1), [q, role, state]);
  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const rows = shown.slice((page - 1) * SIZE, page * SIZE);
  const openTasksOf = (u: User) => tasks.filter((t) => t.assigneeId === u.id && t.status !== "Completed").length;
  const theirs = React.useMemo(() => (viewing ? activity.filter((a) => a.actorId === viewing.id).slice(0, 25) : []), [activity, viewing]);

  return (
    <>
      <PageHeader title="Users" subtitle="Everyone who can sign in. Add people, change their role, or switch an account off. Switching off keeps their history." actions={<Button onClick={() => setForm({ open: true, user: null })}><Plus className="size-4" aria-hidden />Add user</Button>} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Search" htmlFor="us-q" className="min-w-52 flex-1"><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input id="us-q" className="pl-9" placeholder="Name, email or title" value={q} onChange={(e) => setQ(e.target.value)} /></div></Field>
        <Field label="Role" htmlFor="us-role"><Select id="us-role" value={role} onChange={(e) => setRole(e.target.value)}><option value="all">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select></Field>
        <Field label="Status" htmlFor="us-state"><Select id="us-state" value={state} onChange={(e) => setState(e.target.value)}><option value="all">Active and inactive</option><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
      </div>
      <p className="mb-3 text-sm text-muted" aria-live="polite" data-testid="user-count">{shown.length} {shown.length === 1 ? "user" : "users"}</p>
      {rows.length === 0 ? <EmptyState title="No users match" body="Clear the search or the filters." /> : (
        <>
          <TableWrap label="Users">
            <thead><tr><Th>Name</Th><Th>Role and team</Th><Th>Status</Th><Th>Open tasks</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} data-testid="user-row">
                  <Td className="min-w-48"><span className="font-medium">{u.name}</span>{u.id === me.id && <span className="ml-2 text-xs text-muted">(you)</span>}<span className="block text-xs text-muted">{u.email}</span></Td>
                  <Td>{ROLE_LABEL[u.role]}<span className="block text-xs text-muted">{u.title}</span></Td>
                  <Td>{u.active ? <Badge tone="ok">Active</Badge> : <Badge tone="neutral">Inactive</Badge>}</Td>
                  <Td className="tnum">{openTasksOf(u)}</Td>
                  <Td>
                    <span className="flex items-center gap-1">
                      <Button size="sm" variant="secondary" onClick={() => setForm({ open: true, user: u })} aria-label={`Edit ${u.name}`}><Pencil className="size-4" aria-hidden />Edit</Button>
                      <DM.Root>
                        <DM.Trigger asChild>
                          <Button size="sm" variant="ghost" aria-label={`More actions for ${u.name}`}><MoreHorizontal className="size-4" aria-hidden />More</Button>
                        </DM.Trigger>
                        <DM.Portal>
                          <DM.Content align="end" sideOffset={4} className="z-50 min-w-52 rounded-lg border border-line bg-surface p-1 shadow-lg">
                            <DM.Item onSelect={() => setViewing(u)} className={ITEM}><History className="size-4" aria-hidden />View activity</DM.Item>
                            <DM.Item onSelect={() => setResetting(u)} className={ITEM}><KeyRound className="size-4" aria-hidden />Reset password</DM.Item>
                            <DM.Separator className="my-1 h-px bg-line" />
                            <DM.Item disabled={u.id === me.id} onSelect={() => setToggling(u)} className={cn(ITEM, "data-[disabled]:opacity-50")}>
                              {u.active ? <UserX className="size-4" aria-hidden /> : <UserCheck className="size-4" aria-hidden />}{u.active ? "Deactivate" : "Activate"}{u.id === me.id && <span className="text-xs text-muted"> (not your own)</span>}
                            </DM.Item>
                          </DM.Content>
                        </DM.Portal>
                      </DM.Root>
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pagination page={page} pages={pages} total={shown.length} size={SIZE} onPage={setPage} />
        </>
      )}

      <UserForm open={form.open} onOpenChange={(o) => setForm((f) => ({ ...f, open: o }))} editing={form.user} />
      <ConfirmDialog
        open={!!toggling} onOpenChange={(o) => !o && setToggling(null)} danger={!!toggling?.active}
        title={toggling?.active ? `Deactivate ${toggling.name}?` : `Activate ${toggling?.name}?`}
        description={toggling?.active ? "They will not be able to sign in. Their history stays." : "They will be able to sign in again."}
        confirmLabel={toggling?.active ? "Deactivate" : "Activate"}
        onConfirm={() => { if (!toggling) return; const r = toggle(toggling.id); if (r.ok) toast.success(r.message ?? "Done."); else toast.error(r.error); setToggling(null); }}
      >
        {toggling?.active && openTasksOf(toggling) > 0 && <p className="rounded-md bg-warn-soft p-3 text-sm text-warn">{toggling.name} still has {openTasksOf(toggling)} open {openTasksOf(toggling) === 1 ? "task" : "tasks"}. Reassign them from the Tasks page so work does not get stuck.</p>}
      </ConfirmDialog>
      <ConfirmDialog
        open={!!resetting} onOpenChange={(o) => !o && setResetting(null)} title={`Reset the password for ${resetting?.name}?`}
        description="This is a prototype. The reset is recorded in the audit log but no email is sent." confirmLabel="Reset password"
        onConfirm={() => { if (!resetting) return; const r = resetPassword(resetting.id); if (r.ok) toast.success(r.message ?? "Recorded."); else toast.error(r.error); setResetting(null); }}
      />
      <Modal open={!!viewing} onOpenChange={(o) => !o && setViewing(null)} title={`Activity of ${viewing?.name ?? ""}`} description="Their latest actions, newest first." className="max-w-xl">
        {theirs.length ? <Timeline entries={theirs} showOrder /> : <EmptyState title="No activity yet" body="Actions this person takes will be listed here." />}
      </Modal>
    </>
  );
}
