import type { ActionKind, Department, Role } from "@/lib/types";

/**
 * Single source of truth for the 18-stage workflow.
 * No component or store contains stage logic of its own: everything reads this file.
 */
export interface TaskTemplate {
  /** Stage the created task belongs to. */
  stage: number;
  department: Department;
  title: string;
}
export interface NotifyTemplate {
  role: Role;
  title: string;
  kind: "assignment" | "approval" | "revision" | "info";
}
export interface StageConfig {
  id: number;
  name: string;
  short: string;
  department: Department;
  /** Roles that may act on this stage. Super Admin may always act, via override rules. */
  allowedRoles: Role[];
  actions: ActionKind[];
  nextStage: number | null;
  /** Created when this stage is completed. */
  onComplete: { tasks: TaskTemplate[]; notify: NotifyTemplate[]; makeAvailableToExecution?: boolean; closesOrder?: boolean };
  /** Days allowed for the stage task. */
  slaDays: number;
}

/** Work stages: complete it, send it back for revision, or hand it to someone else. */
const WORK: ActionKind[] = ["mark_completed", "request_revision", "reassign"];
/** Review stages also offer Approve and Reject. The UI shows Approve instead of Mark completed there. */
const REVIEW: ActionKind[] = ["mark_completed", "approve", "reject", "request_revision", "reassign"];
const FIRST: ActionKind[] = ["mark_completed", "reject", "reassign"];

export const STAGES: StageConfig[] = [
  {
    id: 1, name: "Customer Enquiry", short: "Enquiry", department: "Sales", allowedRoles: ["sales"],
    actions: FIRST, nextStage: 2, slaDays: 3,
    onComplete: { tasks: [{ stage: 2, department: "Sales", title: "Create the customer order" }], notify: [] },
  },
  {
    id: 2, name: "Order Creation", short: "Order", department: "Sales", allowedRoles: ["sales"],
    actions: ["mark_completed", "reject", "reassign"], nextStage: 3, slaDays: 2,
    onComplete: {
      tasks: [{ stage: 3, department: "Technical", title: "Carry out the site survey" }],
      notify: [{ role: "technical", title: "New order needs a site survey", kind: "assignment" }],
    },
  },
  {
    id: 3, name: "Site Survey", short: "Survey", department: "Technical", allowedRoles: ["technical"],
    actions: WORK, nextStage: 4, slaDays: 5,
    onComplete: { tasks: [{ stage: 4, department: "Technical", title: "Check feasibility" }], notify: [] },
  },
  {
    id: 4, name: "Feasibility", short: "Feasibility", department: "Technical", allowedRoles: ["technical"],
    actions: WORK, nextStage: 5, slaDays: 3,
    onComplete: { tasks: [{ stage: 5, department: "Technical", title: "Prepare system design and proposal" }], notify: [] },
  },
  {
    id: 5, name: "System Design and Proposal", short: "Design", department: "Technical", allowedRoles: ["technical"],
    actions: WORK, nextStage: 6, slaDays: 5,
    onComplete: {
      tasks: [{ stage: 6, department: "Sales", title: "Take the proposal to the customer for approval" }],
      notify: [
        { role: "sales", title: "Technical assessment submitted for review", kind: "approval" },
        { role: "super_admin", title: "Technical assessment submitted", kind: "info" },
      ],
    },
  },
  {
    id: 6, name: "Customer Approval", short: "Approval", department: "Sales", allowedRoles: ["sales"],
    actions: REVIEW, nextStage: 7, slaDays: 7,
    onComplete: {
      tasks: [{ stage: 7, department: "Admin", title: "Create the work order" }],
      notify: [{ role: "admin", title: "Customer approved. Work order needed", kind: "assignment" }],
    },
  },
  {
    id: 7, name: "Work Order Creation", short: "Work order", department: "Admin", allowedRoles: ["admin"],
    actions: WORK, nextStage: 8, slaDays: 2,
    onComplete: { tasks: [{ stage: 8, department: "Admin", title: "Collect and verify documents" }], notify: [] },
  },
  {
    id: 8, name: "Documentation and Applications", short: "Documents", department: "Admin", allowedRoles: ["admin"],
    actions: WORK, nextStage: 9, slaDays: 7,
    onComplete: {
      tasks: [{ stage: 9, department: "Admin", title: "Track approvals and subsidy" }],
      notify: [{ role: "product_execution", title: "Documents verified. Order is open for material planning", kind: "info" }],
      makeAvailableToExecution: true,
    },
  },
  {
    id: 9, name: "Approval and Subsidy Tracking", short: "Subsidy", department: "Admin", allowedRoles: ["admin"],
    actions: WORK, nextStage: 10, slaDays: 10,
    onComplete: {
      tasks: [{ stage: 10, department: "Product Execution", title: "Procure materials" }],
      notify: [{ role: "product_execution", title: "Approvals complete. Start procurement", kind: "assignment" }],
    },
  },
  {
    id: 10, name: "Procurement", short: "Procure", department: "Product Execution", allowedRoles: ["product_execution"],
    actions: WORK, nextStage: 11, slaDays: 10,
    onComplete: { tasks: [{ stage: 11, department: "Product Execution", title: "Inspect delivered material" }], notify: [] },
  },
  {
    id: 11, name: "Material Inspection", short: "Inspect", department: "Product Execution", allowedRoles: ["product_execution"],
    actions: REVIEW, nextStage: 12, slaDays: 2,
    onComplete: {
      tasks: [
        { stage: 12, department: "Product Execution", title: "Plan the installation team and dates" },
        { stage: 12, department: "Product Execution", title: "Install the system on site" },
      ],
      notify: [{ role: "product_execution", title: "Material passed inspection. Installation tasks created", kind: "assignment" }],
    },
  },
  {
    id: 12, name: "Installation", short: "Install", department: "Product Execution", allowedRoles: ["product_execution"],
    actions: WORK, nextStage: 13, slaDays: 7,
    onComplete: {
      tasks: [
        { stage: 13, department: "Product Execution", title: "Quality check of the installation" },
        { stage: 14, department: "Technical", title: "Prepare the commissioning visit" },
      ],
      notify: [{ role: "technical", title: "Installation done. Inspection and commissioning tasks created", kind: "assignment" }],
    },
  },
  {
    id: 13, name: "Quality Control", short: "Quality", department: "Product Execution", allowedRoles: ["product_execution"],
    actions: REVIEW, nextStage: 14, slaDays: 2,
    onComplete: {
      tasks: [{ stage: 14, department: "Technical", title: "Test and commission the system" }],
      notify: [{ role: "technical", title: "Quality control passed. Ready for commissioning", kind: "assignment" }],
    },
  },
  {
    id: 14, name: "Testing and Commissioning", short: "Commission", department: "Technical", allowedRoles: ["technical"],
    actions: WORK, nextStage: 15, slaDays: 3,
    onComplete: { tasks: [{ stage: 15, department: "Technical", title: "Complete meter and grid sync" }], notify: [] },
  },
  {
    id: 15, name: "Meter and Grid Sync", short: "Grid sync", department: "Technical", allowedRoles: ["technical"],
    actions: WORK, nextStage: 16, slaDays: 7,
    onComplete: {
      tasks: [
        { stage: 16, department: "Admin", title: "Complete final documentation" },
        { stage: 17, department: "Admin", title: "Prepare the handover checklist" },
      ],
      notify: [
        { role: "admin", title: "Final technical verification done. Handover tasks created", kind: "assignment" },
        { role: "super_admin", title: "Final technical verification done", kind: "info" },
      ],
    },
  },
  {
    id: 16, name: "Final Documentation", short: "Final docs", department: "Admin", allowedRoles: ["admin"],
    actions: WORK, nextStage: 17, slaDays: 3,
    onComplete: { tasks: [], notify: [] },
  },
  {
    id: 17, name: "Handover", short: "Handover", department: "Admin", allowedRoles: ["admin"],
    actions: WORK, nextStage: 18, slaDays: 3,
    onComplete: {
      tasks: [{ stage: 18, department: "Admin", title: "Schedule the first after-sales check" }],
      notify: [
        { role: "sales", title: "Handover complete. The order is closed", kind: "info" },
        { role: "super_admin", title: "Handover complete. The order is closed", kind: "info" },
      ],
      closesOrder: true,
    },
  },
  {
    id: 18, name: "After-sales", short: "After-sales", department: "Admin", allowedRoles: ["admin"],
    actions: ["reassign"], nextStage: null, slaDays: 30,
    onComplete: { tasks: [], notify: [] },
  },
];

export const STAGE_COUNT = STAGES.length;
export const stageOf = (id: number): StageConfig => {
  const s = STAGES[id - 1];
  if (!s) throw new Error(`Unknown stage ${id}`);
  return s;
};

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  sales: "Sales",
  technical: "Technical",
  admin: "Admin",
  product_execution: "Product Execution",
};
export const ROLES: Role[] = ["super_admin", "sales", "technical", "admin", "product_execution"];
export const ROLE_DEPARTMENT: Record<Role, Department | "Management"> = {
  super_admin: "Management", sales: "Sales", technical: "Technical", admin: "Admin", product_execution: "Product Execution",
};
export const DEPARTMENTS: Department[] = ["Sales", "Technical", "Admin", "Product Execution"];
export const departmentRole = (d: Department): Role =>
  ({ Sales: "sales", Technical: "technical", Admin: "admin", "Product Execution": "product_execution" } as const)[d];

export const ACTION_LABEL: Record<ActionKind, string> = {
  approve: "Approve",
  reject: "Reject",
  request_revision: "Request revision",
  reassign: "Reassign",
  mark_completed: "Mark completed",
};
export const REMARKS_REQUIRED: ActionKind[] = ["reject", "request_revision"];

/** Where to go in the workspace for each stage's working screen. */
export const STAGE_WORKSPACE: Record<number, string> = {
  1: "/sales/orders/new", 2: "/sales/orders/new", 3: "/technical/survey", 4: "/technical/feasibility",
  5: "/technical/design", 6: "/sales/proposals", 7: "/admin/documents", 8: "/admin/documents", 9: "/admin/subsidy",
  10: "/execution/procurement", 11: "/execution/inspection", 12: "/execution/installation", 13: "/execution/quality",
  14: "/technical/commissioning", 15: "/technical/commissioning", 16: "/admin/handover", 17: "/admin/handover", 18: "/admin/handover",
};
