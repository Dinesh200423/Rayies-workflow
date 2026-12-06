export type Role = "super_admin" | "sales" | "technical" | "admin" | "product_execution";
export type Department = "Sales" | "Technical" | "Admin" | "Product Execution";
export type ActionKind = "approve" | "reject" | "request_revision" | "reassign" | "mark_completed";
export type Priority = "Low" | "Medium" | "High" | "Urgent";
export type OrderStatus = "Active" | "Revision Required" | "Rejected" | "On Hold" | "Closed" | "Cancelled";
export type TaskStatus =
  | "Not Started" | "Assigned" | "In Progress" | "Waiting for Approval" | "Revision Required" | "Completed" | "Overdue";
export type SiteType = "Residential" | "Commercial" | "Industrial";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: Department | "Management";
  /** Label inside a role, for example Procurement Executive. */
  title: string;
  active: boolean;
  phone: string;
}

export interface Customer {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  city: string;
  type: SiteType;
}

export interface ChecklistItem { id: string; label: string; done: boolean }

export interface SurveyRecord {
  status: "Not started" | "In progress" | "Submitted";
  roofArea: number; // m2
  roofType: string;
  shadingPct: number;
  tilt: number;
  azimuth: number;
  checklist: ChecklistItem[];
  photos: string[];
  reportName: string;
  notes: string;
}
export interface FeasibilityRecord {
  status: "Not started" | "In progress" | "Submitted";
  verdict: "Feasible" | "Feasible with changes" | "Not feasible" | "Pending";
  structuralOk: boolean;
  loadOk: boolean;
  notes: string;
}
export interface ProposalRecord {
  status: "Not started" | "Draft" | "Submitted" | "Approved" | "Rejected" | "Revision Requested";
  systemKw: number;
  panels: number;
  inverter: string;
  estimatedYield: number; // kWh per year
  price: number;
  paybackYears: number;
  subsidyAmount: number;
  customerRemarks: string;
}
export interface DocumentItem {
  id: string;
  orderId: string;
  name: string;
  required: boolean;
  status: "Required" | "Uploaded" | "Verified" | "Rejected";
  fileName: string;
  rejectReason: string;
  updatedAt: string;
}
export interface ApplicationRecord {
  id: string;
  kind: string;
  reference: string;
  status: "Not started" | "Drafted" | "Submitted" | "Approved" | "Query raised";
}
export interface SubsidyRecord {
  eligible: "Yes" | "No" | "Under review";
  scheme: string;
  amount: number;
  status: "Not started" | "Under review" | "Internally approved" | "Disbursement awaited" | "Received";
  notes: string;
}
export interface MaterialLine { id: string; item: string; qty: number; unit: string }
export interface ProcurementRecord {
  status: "Not started" | "Purchase request raised" | "PO issued" | "In transit" | "Delivered";
  supplier: string;
  poRef: string;
  expectedDelivery: string;
  materials: MaterialLine[];
}
export interface InspectionRecord {
  status: "Not started" | "In progress" | "Completed";
  checklist: ChecklistItem[];
}
export interface InstallationRecord {
  status: "Not started" | "Scheduled" | "In progress" | "Completed";
  team: string;
  startDate: string;
  endDate: string;
  progress: number;
  checklist: ChecklistItem[];
  photos: string[];
}
export interface QualityRecord {
  status: "Not started" | "Passed" | "Rework required";
  reworkNotes: string;
  checklist: ChecklistItem[];
}
export interface CommissioningRecord {
  status: "Not started" | "In progress" | "Completed";
  checklist: ChecklistItem[];
  meterStatus: "Not applied" | "Applied" | "Meter installed" | "Grid synced";
  gridNotes: string;
}
export interface HandoverRecord {
  status: "Not started" | "In progress" | "Completed";
  checklist: ChecklistItem[];
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  site: string;
  city: string;
  siteType: SiteType;
  capacityKw: number;
  stage: number; // 1..18
  status: OrderStatus;
  priority: Priority;
  assigneeId: string | null;
  createdAt: string;
  stageEnteredAt: string;
  targetDate: string;
  completedAt: string | null;
  value: number;
  peAvailable: boolean;
  blockers: string[];
  survey: SurveyRecord;
  feasibility: FeasibilityRecord;
  proposal: ProposalRecord;
  applications: ApplicationRecord[];
  subsidy: SubsidyRecord;
  procurement: ProcurementRecord;
  materialInspection: InspectionRecord;
  installation: InstallationRecord;
  quality: QualityRecord;
  commissioning: CommissioningRecord;
  handover: HandoverRecord;
}

export interface Task {
  id: string;
  orderId: string;
  stage: number;
  title: string;
  department: Department;
  assigneeId: string | null;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  createdAt: string;
  completedAt: string | null;
}
export interface NotificationItem {
  id: string;
  toRole: Role;
  title: string;
  body: string;
  orderId: string | null;
  taskId: string | null;
  kind: "assignment" | "approval" | "revision" | "reminder" | "overdue" | "info";
  createdAt: string;
  read: boolean;
  /** Sample data, never sent anywhere. */
  sample: boolean;
}
export interface ActivityEntry {
  id: string;
  orderId: string | null;
  actorId: string;
  actorName: string;
  actorRole: Role;
  text: string;
  kind: string;
  at: string;
  remarks?: string;
}
export interface CommentItem {
  id: string; orderId: string; authorId: string; authorName: string; text: string; at: string; internal: boolean;
}
