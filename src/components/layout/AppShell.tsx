"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as DM from "@radix-ui/react-dropdown-menu";
import * as D from "@radix-ui/react-dialog";
import { Bell, ChevronDown, ChevronsLeft, ChevronsRight, HelpCircle, LogOut, Menu, RotateCcw, Search, X, ChevronRight } from "lucide-react";
import { BRAND } from "@/config/brand";
import { Wordmark } from "@/components/brand/Logo";
import { NavIcon } from "./Icon";
import { useStore } from "@/store/useStore";
import { useCurrentUser } from "@/store/hooks";
import { NAV, canOpen } from "@/lib/permissions";
import { ROLES, ROLE_LABEL } from "@/workflow/config";
import { cn } from "@/lib/cn";
import { PageSkeleton } from "@/components/ui/states";
import { AccessDenied } from "./AccessDenied";
import { toast } from "@/components/ui/toast";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { initials } from "@/lib/format";
import { WalkthroughButton } from "@/components/walkthrough/Walkthrough";

const SEG_LABEL: Record<string, string> = {
  sales: "Sales", technical: "Technical", admin: "Admin", execution: "Product Execution", enquiries: "Enquiries", orders: "Orders", detail: "Order detail", new: "New",
};

function Crumbs({ pathname }: { pathname: string }) {
  const params = useSearchParams();
  const segs = pathname.split("/").filter(Boolean);
  const items: { label: string; href?: string }[] = [{ label: "Home", href: "/dashboard" }];
  let acc = "";
  segs.forEach((seg, i) => {
    acc += `/${seg}`;
    const nav = NAV.find((n) => n.href === acc);
    let label = nav?.label ?? SEG_LABEL[seg] ?? seg;
    if (seg === "detail" && params?.get("id")) label = params.get("id")!;
    items.push({ label, href: i < segs.length - 1 && (nav || seg === "orders") ? (seg === "orders" ? "/orders" : acc) : undefined });
  });
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1 text-sm text-muted">
        {items.map((it, i) => (
          <li key={i} className={cn("flex min-w-0 items-center gap-1", i > 0 && i < items.length - 1 && "hidden sm:flex")}>
            {i > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
            {it.href && i < items.length - 1 ? (
              <Link href={it.href} className="truncate hover:text-text hover:underline">{it.label}</Link>
            ) : (
              <span className={cn("truncate", i === items.length - 1 && "font-medium text-text")} aria-current={i === items.length - 1 ? "page" : undefined}>{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const role = useCurrentUser().role;
  const allOrders = useStore((s) => s.orders);
  const orders = React.useMemo(() => (role === "product_execution" ? allOrders.filter((o) => o.peAvailable) : allOrders), [allOrders, role]);
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const term = q.trim().toLowerCase();
  const results = term.length < 2 ? [] : orders.filter((o) => `${o.id} ${o.customerName} ${o.city}`.toLowerCase().includes(term)).slice(0, 6);
  return (
    <div className="relative w-full max-w-sm" role="search">
      <label htmlFor="global-search" className="sr-only">Search orders and customers</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        id="global-search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Escape") { setOpen(false); setQ(""); }
          if (e.key === "Enter" && results[0]) { router.push(`/orders/detail?id=${results[0].id}`); setOpen(false); setQ(""); }
        }}
        placeholder="Search orders or customers" autoComplete="off" role="combobox" aria-expanded={open && results.length > 0} aria-controls="search-results"
        className="min-h-11 w-full rounded-md border border-line bg-paper pl-9 pr-3 text-sm placeholder:text-muted md:min-h-10"
      />
      {open && q.trim().length >= 2 && (
        <ul id="search-results" className="absolute left-0 right-0 top-full z-40 mt-1 max-h-80 overflow-auto rounded-lg border border-line bg-surface p-1 shadow-lg">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-muted">No orders match “{q}”. Try an order ID or a customer name.</li>}
          {results.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/detail?id=${o.id}`} onClick={() => { setOpen(false); setQ(""); }} className="flex min-h-11 flex-col justify-center rounded-md px-3 py-1.5 hover:bg-paper">
                <span className="text-sm font-medium">{o.id} · {o.customerName}</span>
                <span className="text-xs text-muted">{o.city}, {o.capacityKw} kW</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RoleSwitcher({ compact }: { compact?: boolean }) {
  const user = useCurrentUser();
  const switchRole = useStore((s) => s.switchRole);
  const router = useRouter();
  const pathname = usePathname();
  return (
    <DM.Root>
      <DM.Trigger asChild>
        <button className={cn("touch inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium hover:bg-paper", compact && "w-full justify-between")}>
          <span className="text-muted">Demo role</span>
          <span>{ROLE_LABEL[user.role]}</span>
          <ChevronDown className="size-4" aria-hidden />
        </button>
      </DM.Trigger>
      <DM.Portal>
        <DM.Content align="end" sideOffset={6} className="z-50 min-w-56 rounded-lg border border-line bg-surface p-1 shadow-lg">
          <DM.Label className="px-3 py-2 text-xs font-semibold text-muted">Switch role for this demo</DM.Label>
          <DM.RadioGroup value={user.role} onValueChange={(v) => {
            switchRole(v as (typeof ROLES)[number]);
            toast.success(`Now viewing as ${ROLE_LABEL[v as (typeof ROLES)[number]]}`);
            if (!canOpen(v as (typeof ROLES)[number], pathname)) router.push("/dashboard");
          }}>
            {ROLES.map((r) => (
              <DM.RadioItem key={r} value={r} className="flex min-h-11 cursor-pointer items-center justify-between rounded-md px-3 text-sm outline-none data-[highlighted]:bg-paper data-[state=checked]:font-semibold">
                {ROLE_LABEL[r]}
                <DM.ItemIndicator><span className="text-xs text-signal">Current</span></DM.ItemIndicator>
              </DM.RadioItem>
            ))}
          </DM.RadioGroup>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

function ProfileMenu() {
  const user = useCurrentUser();
  const logout = useStore((s) => s.logout);
  const reset = useStore((s) => s.reset);
  const router = useRouter();
  const [confirm, setConfirm] = React.useState(false);
  return (
    <>
      <DM.Root>
        <DM.Trigger asChild>
          <button className="touch inline-flex items-center gap-2 rounded-md px-1.5 hover:bg-neutral-soft">
            <span className="sr-only">Profile: {user.name}, {ROLE_LABEL[user.role]}</span>
            <span className="flex size-9 items-center justify-center rounded-full bg-ink-800 text-xs font-semibold text-white" aria-hidden>{initials(user.name)}</span>
          </button>
        </DM.Trigger>
        <DM.Portal>
          <DM.Content align="end" sideOffset={6} className="z-50 w-64 rounded-lg border border-line bg-surface p-1 shadow-lg">
            <div className="px-3 py-2">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-muted">{ROLE_LABEL[user.role]} · {user.department}</p>
              <p className="text-xs text-muted">{user.title}</p>
            </div>
            <DM.Separator className="my-1 h-px bg-line" />
            <DM.Item onSelect={() => setConfirm(true)} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm outline-none data-[highlighted]:bg-paper">
              <RotateCcw className="size-4" aria-hidden /> Reset demo data
            </DM.Item>
            <DM.Item onSelect={() => { logout(); router.push("/login"); }} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm outline-none data-[highlighted]:bg-paper">
              <LogOut className="size-4" aria-hidden /> Sign out
            </DM.Item>
          </DM.Content>
        </DM.Portal>
      </DM.Root>
      <Modal open={confirm} onOpenChange={setConfirm} title="Reset demo data?" description="This restores the original sample orders, tasks and history. Anything you created in this demo is removed.">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => { reset(); setConfirm(false); toast.success("Demo data was reset to the sample set."); }}>Reset demo data</Button>
        </div>
      </Modal>
    </>
  );
}

function Bells() {
  const user = useCurrentUser();
  const count = useStore((s) => s.notifications.filter((n) => n.toRole === user.role && !n.read).length);
  return (
    <Link href="/notifications" className="touch relative inline-flex items-center justify-center rounded-md hover:bg-neutral-soft" aria-label={`Notifications, ${count} unread`}>
      <Bell className="size-5" aria-hidden />
      {count > 0 && <span data-testid="unread-count" className="tnum absolute right-1 top-1 min-w-5 rounded-full bg-bad px-1 text-center text-[11px] font-bold leading-5 text-white">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}

function HelpButton() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button className="touch inline-flex items-center justify-center rounded-md hover:bg-neutral-soft" aria-label="Help" onClick={() => setOpen(true)}>
        <HelpCircle className="size-5" aria-hidden />
      </button>
      <Modal open={open} onOpenChange={setOpen} title="How this prototype works" description={BRAND.tagline}>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>Use <strong>Demo role</strong> in the top bar to switch between Super Admin, Sales, Technical, Admin and Product Execution.</li>
          <li>Each order moves through 18 fixed stages. Only the owning department can complete a stage.</li>
          <li>Everything you do is saved in this browser only. Use <strong>Reset demo data</strong> in the profile menu to start over.</li>
          <li>All data is sample data. No email, SMS or government portal is connected.</li>
        </ul>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setOpen(false)}>Close</Button>
          <Link href="/help" onClick={() => setOpen(false)} className="touch inline-flex items-center justify-center rounded-md bg-signal px-4 text-sm font-medium text-white hover:bg-signal-dark">Open the full guide</Link>
        </div>
      </Modal>
    </>
  );
}

const TEAM_GROUPS = ["Sales", "Technical", "Admin", "Execution"];

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const user = useCurrentUser();
  const pathname = usePathname();
  const items = NAV.filter((n) => n.roles.includes(user.role));
  const groups = Array.from(new Set(items.map((n) => n.group)));
  const isActive = (href: string) => pathname.replace(/\/$/, "") === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
  // Super Admin can open every team's screens, so those groups start closed to keep the menu short.
  const [manual, setManual] = React.useState<Record<string, boolean>>({});
  const isOpen = (g: string) => {
    if (collapsed) return true;
    if (items.some((n) => n.group === g && isActive(n.href))) return true;
    return manual[g] ?? !(user.role === "super_admin" && TEAM_GROUPS.includes(g));
  };
  return (
    <nav aria-label="Main" className="on-dark flex h-full flex-col gap-3 overflow-y-auto px-3 py-4">
      <div className={cn("px-2 pb-1", collapsed && "flex justify-center px-0")}>
        {collapsed ? <Wordmark className="[&>span:last-child]:hidden" dark /> : <Wordmark dark />}
      </div>
      {groups.map((g) => {
        const open = isOpen(g);
        const inGroup = items.filter((n) => n.group === g);
        return (
          <div key={g}>
            {!collapsed && (
              <button
                type="button" aria-expanded={open} onClick={() => setManual((m) => ({ ...m, [g]: !open }))}
                className="touch flex w-full items-center justify-between rounded-md px-3 text-xs font-semibold text-ink-300 hover:text-white"
              >
                <span>{g}</span>
                <ChevronDown className={cn("size-4 transition-transform", !open && "-rotate-90")} aria-hidden />
              </button>
            )}
            {open && (
              <ul className="flex flex-col gap-0.5">
                {inGroup.map((n) => {
                  const active = isActive(n.href);
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href} onClick={onNavigate} title={collapsed ? n.label : undefined} aria-current={active ? "page" : undefined}
                        className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium", active ? "bg-ink-700 text-white shadow-[inset_3px_0_0_#F2A516]" : "text-ink-200 hover:bg-ink-800 hover:text-white", collapsed && "justify-center px-0")}
                      >
                        <NavIcon name={n.icon} />
                        <span className={collapsed ? "sr-only" : ""}>{n.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useStore((s) => s.hydrated);
  const authed = useStore((s) => s.session.authed);
  const user = useCurrentUser();
  const [collapsed, setCollapsed] = React.useState(false);
  const [drawer, setDrawer] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 1100px)");
    setCollapsed(mq.matches);
    const on = (e: MediaQueryListEvent) => setCollapsed(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  React.useEffect(() => setDrawer(false), [pathname]);
  React.useEffect(() => {
    if (!hydrated) return;
    if (!authed) router.replace("/login");
    else if (!user.active) router.replace("/deactivated");
  }, [hydrated, authed, user.active, router]);

  if (!hydrated || !authed || !user.active) return <div className="min-h-screen"><PageSkeleton /></div>;
  const allowed = canOpen(user.role, pathname);

  return (
    <div className="flex min-h-screen">
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 bg-ink-900 transition-[width] md:block", collapsed ? "w-[72px]" : "w-64")}>
        <Sidebar collapsed={collapsed} />
      </aside>
      <D.Root open={drawer} onOpenChange={setDrawer}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-ink-950/60 md:hidden" />
          <D.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-ink-900 md:hidden">
            <D.Title className="sr-only">Navigation</D.Title>
            <D.Close className="on-dark touch absolute right-1 top-2 z-10 inline-flex items-center justify-center text-white" aria-label="Close navigation"><X className="size-5" aria-hidden /></D.Close>
            <Sidebar collapsed={false} onNavigate={() => setDrawer(false)} />
          </D.Content>
        </D.Portal>
      </D.Root>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-surface px-3 py-2 md:px-6">
          <button className="touch inline-flex items-center justify-center rounded-md hover:bg-neutral-soft md:hidden" aria-label="Open navigation" onClick={() => setDrawer(true)}><Menu className="size-5" aria-hidden /></button>
          <button className="touch hidden items-center justify-center rounded-md hover:bg-neutral-soft md:inline-flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? <ChevronsRight className="size-5" aria-hidden /> : <ChevronsLeft className="size-5" aria-hidden />}
          </button>
          <div className="min-w-0 flex-1"><React.Suspense fallback={null}><Crumbs pathname={pathname} /></React.Suspense></div>
          <div className="order-last w-full lg:order-none lg:w-80 lg:flex-none"><GlobalSearch /></div>
          <div className="ml-auto flex items-center gap-1">
            <div className="hidden lg:block"><WalkthroughButton /></div>
            <div className="hidden sm:block"><RoleSwitcher /></div>
            <Bells />
            <HelpButton />
            <ProfileMenu />
          </div>
          <div className="w-full sm:hidden"><RoleSwitcher compact /></div>
        </header>
        <main id="main" className="page-in mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-8" tabIndex={-1}>
          {allowed ? children : <AccessDenied />}
        </main>
        <footer className="border-t border-line px-4 py-3 text-xs text-muted md:px-8">
          <span data-testid="proto-label">Prototype: sample data</span> · {BRAND.name}. {BRAND.tagline}
        </footer>
      </div>
    </div>
  );
}
