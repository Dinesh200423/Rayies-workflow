import type { Role } from "./types";

export type RecordKey =
  | "survey" | "feasibility" | "proposal" | "applications" | "subsidy" | "documents" | "procurement"
  | "materialInspection" | "installation" | "quality" | "commissioning" | "handover" | "blockers";

/** Which role owns which record. Super Admin can edit all. Nobody edits another department's records. */
export const RECORD_OWNER: Record<RecordKey, Role[]> = {
  survey: ["technical"], feasibility: ["technical"], proposal: ["technical"], commissioning: ["technical"],
  applications: ["admin"], subsidy: ["admin"], documents: ["admin"], handover: ["admin"],
  procurement: ["product_execution"], materialInspection: ["product_execution"], installation: ["product_execution"], quality: ["product_execution"],
  blockers: ["sales", "technical", "admin", "product_execution"],
};
export const canEditRecord = (role: Role, key: RecordKey) => role === "super_admin" || RECORD_OWNER[key].includes(role);

export interface NavItem { label: string; href: string; icon: string; roles: Role[]; group: string }

const ALL: Role[] = ["super_admin", "sales", "technical", "admin", "product_execution"];
export const NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "layout", roles: ALL, group: "Workspace" },
  { label: "Orders", href: "/orders", icon: "list", roles: ALL, group: "Workspace" },
  { label: "Tasks", href: "/tasks", icon: "check", roles: ALL, group: "Workspace" },
  { label: "Notifications", href: "/notifications", icon: "bell", roles: ALL, group: "Workspace" },

  { label: "Customers", href: "/sales/customers", icon: "users", roles: ["sales", "super_admin"], group: "Sales" },
  { label: "New enquiry", href: "/sales/enquiries/new", icon: "plus", roles: ["sales", "super_admin"], group: "Sales" },
  { label: "New order", href: "/sales/orders/new", icon: "file", roles: ["sales", "super_admin"], group: "Sales" },
  { label: "Proposal review", href: "/sales/proposals", icon: "eye", roles: ["sales", "super_admin"], group: "Sales" },

  { label: "Assigned orders", href: "/technical/orders", icon: "list", roles: ["technical", "super_admin"], group: "Technical" },
  { label: "Site survey", href: "/technical/survey", icon: "map", roles: ["technical", "super_admin"], group: "Technical" },
  { label: "Feasibility", href: "/technical/feasibility", icon: "check", roles: ["technical", "super_admin"], group: "Technical" },
  { label: "Design and proposal", href: "/technical/design", icon: "pen", roles: ["technical", "super_admin"], group: "Technical" },
  { label: "Commissioning", href: "/technical/commissioning", icon: "bolt", roles: ["technical", "super_admin"], group: "Technical" },

  { label: "Documents", href: "/admin/documents", icon: "file", roles: ["admin", "super_admin"], group: "Admin" },
  { label: "Applications", href: "/admin/applications", icon: "send", roles: ["admin", "super_admin"], group: "Admin" },
  { label: "Subsidy tracking", href: "/admin/subsidy", icon: "coins", roles: ["admin", "super_admin"], group: "Admin" },
  { label: "Handover", href: "/admin/handover", icon: "key", roles: ["admin", "super_admin"], group: "Admin" },

  { label: "Material requirement", href: "/execution/materials", icon: "box", roles: ["product_execution", "super_admin"], group: "Execution" },
  { label: "Procurement", href: "/execution/procurement", icon: "truck", roles: ["product_execution", "super_admin"], group: "Execution" },
  { label: "Material inspection", href: "/execution/inspection", icon: "check", roles: ["product_execution", "super_admin"], group: "Execution" },
  { label: "Installation", href: "/execution/installation", icon: "wrench", roles: ["product_execution", "super_admin"], group: "Execution" },
  { label: "Quality control", href: "/execution/quality", icon: "shield", roles: ["product_execution", "super_admin"], group: "Execution" },

  { label: "Reports", href: "/reports", icon: "chart", roles: ["super_admin"], group: "Management" },
  { label: "Users", href: "/users", icon: "users", roles: ["super_admin"], group: "Management" },
  { label: "Audit log", href: "/audit", icon: "scroll", roles: ["super_admin"], group: "Management" },
  { label: "Settings", href: "/settings", icon: "gear", roles: ALL, group: "Account" },
  { label: "Help and guide", href: "/help", icon: "help", roles: ALL, group: "Account" },
];

const PREFIX_ROLES: [string, Role[]][] = [
  ["/sales", ["sales", "super_admin"]],
  ["/technical", ["technical", "super_admin"]],
  ["/admin", ["admin", "super_admin"]],
  ["/execution", ["product_execution", "super_admin"]],
  ["/reports", ["super_admin"]],
  ["/users", ["super_admin"]],
  ["/audit", ["super_admin"]],
];
export function canOpen(role: Role, pathname: string): boolean {
  const p = pathname.replace(/\/+$/, "") || "/";
  for (const [prefix, roles] of PREFIX_ROLES) if (p === prefix || p.startsWith(prefix + "/")) return roles.includes(role);
  return true;
}
