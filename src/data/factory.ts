import type {
  ApplicationRecord, ChecklistItem, DocumentItem, Order, Priority, SiteType,
} from "@/lib/types";
import { addDays } from "@/config/mockClock";

export const SURVEY_ITEMS = [
  "Roof access confirmed", "Shadow analysis done", "Roof dimensions measured",
  "Structure condition checked", "Electrical panel inspected", "Photos captured",
];
export const MATERIAL_INSPECTION_ITEMS = [
  "Quantity matches the purchase order", "Panels free of damage", "Inverter serial numbers recorded",
  "Mounting structure checked", "Cables and connectors checked",
];
export const INSTALL_ITEMS = [
  "Mounting structure fixed", "Panels placed and clamped", "DC wiring done", "Inverter and AC wiring done", "Earthing and lightning arrestor fitted",
];
export const QUALITY_ITEMS = [
  "Panel alignment and tilt", "Wiring and terminations", "Earthing resistance", "Inverter configuration", "Site cleanliness",
];
export const COMMISSION_ITEMS = [
  "Insulation resistance test", "Open-circuit voltage check", "Inverter start-up", "Monitoring portal live", "Customer walkthrough",
];
export const HANDOVER_ITEMS = [
  "Final documents shared with customer", "O&M manual handed over", "Warranty cards handed over",
  "Monitoring app access given", "Customer sign-off received", "Payment closure confirmed",
];
export const DOC_NAMES = [
  "Identity proof", "Address proof", "Latest electricity bill", "Property ownership or NOC",
  "Site photographs", "Sanctioned load letter", "Signed proposal", "Bank details for subsidy",
];

export function checklist(prefix: string, labels: string[], doneCount: number): ChecklistItem[] {
  return labels.map((label, i) => ({ id: `${prefix}-${i + 1}`, label, done: i < doneCount }));
}

export function docsFor(orderId: string, stamp: string, mode: "empty" | "required" | "mixed" | "verified"): DocumentItem[] {
  return DOC_NAMES.map((name, i) => {
    let status: DocumentItem["status"] = "Required";
    let rejectReason = "";
    if (mode === "verified") status = "Verified";
    if (mode === "mixed") {
      status = i < 4 ? "Verified" : i < 6 ? "Uploaded" : i === 6 ? "Rejected" : "Required";
      if (status === "Rejected") rejectReason = "Signature page is cut off. Upload the full scan.";
    }
    const fileName = status === "Required" ? "" : `${name.toLowerCase().replace(/[^a-z]+/g, "-")}.pdf`;
    return { id: `${orderId}-doc-${i + 1}`, orderId, name, required: true, status, fileName, rejectReason, updatedAt: stamp };
  });
}

export function applicationsFor(orderId: string, status: ApplicationRecord["status"]): ApplicationRecord[] {
  return [
    { id: `${orderId}-app-1`, kind: "Net metering application", reference: status === "Not started" ? "" : `NM-${orderId.slice(-3)}`, status },
    { id: `${orderId}-app-2`, kind: "Subsidy application", reference: status === "Not started" ? "" : `SB-${orderId.slice(-3)}`, status },
    { id: `${orderId}-app-3`, kind: "Local authority NOC", reference: status === "Not started" ? "" : `NOC-${orderId.slice(-3)}`, status },
  ];
}

export interface NewOrderInput {
  id: string;
  customerId: string;
  customerName: string;
  site: string;
  city: string;
  siteType: SiteType;
  capacityKw: number;
  priority: Priority;
  assigneeId: string | null;
  createdAt: string;
  stage?: number;
  notes?: string;
}

export function newOrder(i: NewOrderInput): Order {
  const kw = i.capacityKw;
  return {
    id: i.id, customerId: i.customerId, customerName: i.customerName, site: i.site, city: i.city,
    siteType: i.siteType, capacityKw: kw, stage: i.stage ?? 1, status: "Active", priority: i.priority,
    assigneeId: i.assigneeId, createdAt: i.createdAt, stageEnteredAt: i.createdAt,
    targetDate: addDays(i.createdAt, 75), completedAt: null,
    value: Math.round(kw * 52000 + (kw > 20 ? 0 : 18000)), peAvailable: false, blockers: [],
    survey: { status: "Not started", roofArea: 0, roofType: "", shadingPct: 0, tilt: 0, azimuth: 0, checklist: checklist(`${i.id}-sv`, SURVEY_ITEMS, 0), photos: [], reportName: "", notes: "" },
    feasibility: { status: "Not started", verdict: "Pending", structuralOk: false, loadOk: false, notes: "" },
    proposal: { status: "Not started", systemKw: kw, panels: Math.ceil((kw * 1000) / 540), inverter: "", estimatedYield: 0, price: 0, paybackYears: 0, subsidyAmount: 0, customerRemarks: "" },
    applications: [],
    subsidy: { eligible: "Under review", scheme: "", amount: 0, status: "Not started", notes: "" },
    procurement: { status: "Not started", supplier: "", poRef: "", expectedDelivery: "", materials: [] },
    materialInspection: { status: "Not started", checklist: checklist(`${i.id}-mi`, MATERIAL_INSPECTION_ITEMS, 0) },
    installation: { status: "Not started", team: "", startDate: "", endDate: "", progress: 0, checklist: checklist(`${i.id}-in`, INSTALL_ITEMS, 0), photos: [] },
    quality: { status: "Not started", reworkNotes: "", checklist: checklist(`${i.id}-qc`, QUALITY_ITEMS, 0) },
    commissioning: { status: "Not started", checklist: checklist(`${i.id}-cm`, COMMISSION_ITEMS, 0), meterStatus: "Not applied", gridNotes: "" },
    handover: { status: "Not started", checklist: checklist(`${i.id}-ho`, HANDOVER_ITEMS, 0) },
  };
}

export function materialsFor(orderId: string, kw: number) {
  return [
    { id: `${orderId}-m1`, item: "Solar panels 540 Wp", qty: Math.ceil((kw * 1000) / 540), unit: "nos" },
    { id: `${orderId}-m2`, item: `Inverter ${kw >= 20 ? "three-phase" : "single-phase"}`, qty: kw >= 40 ? 2 : 1, unit: "nos" },
    { id: `${orderId}-m3`, item: "Mounting structure set", qty: Math.max(1, Math.ceil(kw / 5)), unit: "sets" },
    { id: `${orderId}-m4`, item: "DC cable", qty: Math.round(kw * 20), unit: "m" },
    { id: `${orderId}-m5`, item: "AC cable", qty: Math.round(kw * 8), unit: "m" },
    { id: `${orderId}-m6`, item: "Earthing and protection kit", qty: 1, unit: "set" },
  ];
}

/** Fill the per-department records so they agree with the stage the order is at. */
export function recordsForStage(o: Order, hashN: number, stamp: string): { order: Order; documents: DocumentItem[] } {
  const s = o.stage;
  const kw = o.capacityKw;
  const res = o.siteType === "Residential";
  const closed = o.status === "Closed";
  const order: Order = { ...o };

  order.survey = {
    ...o.survey,
    status: s > 3 ? "Submitted" : s === 3 ? "In progress" : "Not started",
    roofArea: s >= 3 ? Math.round(kw * 7.5) : 0, roofType: s >= 3 ? (res ? "RCC flat roof" : "Metal sheet roof") : "",
    shadingPct: s >= 3 ? 3 + (hashN % 7) : 0, tilt: s >= 3 ? 15 : 0, azimuth: s >= 3 ? 180 : 0,
    checklist: checklist(`${o.id}-sv`, SURVEY_ITEMS, s > 3 ? 6 : s === 3 ? 3 : 0),
    photos: s > 3 ? ["roof-north.jpg", "roof-south.jpg", "main-panel.jpg"] : [],
    reportName: s > 3 ? `survey-report-${o.id.slice(-3)}.pdf` : "",
    notes: s >= 3 ? "Clear south-facing roof area. Minor shading from water tank in the morning." : "",
  };
  order.feasibility = {
    status: s > 4 ? "Submitted" : s === 4 ? "In progress" : "Not started",
    verdict: s > 4 ? "Feasible" : "Pending", structuralOk: s > 4, loadOk: s > 4,
    notes: s > 4 ? "Roof can carry the planned load. Sanctioned load is sufficient." : "",
  };
  const price = Math.round(kw * 48500);
  order.proposal = {
    ...o.proposal,
    status: s > 6 ? "Approved" : s === 6 ? "Submitted" : s === 5 ? "Draft" : "Not started",
    inverter: s >= 5 ? (kw >= 20 ? "Three-phase string inverter" : "Single-phase string inverter") : "",
    estimatedYield: s >= 5 ? Math.round(kw * 1450) : 0, price: s >= 5 ? price : 0,
    paybackYears: s >= 5 ? (res ? 4.5 : 5.2) : 0, subsidyAmount: s >= 5 && res ? Math.min(kw, 3) * 18000 : 0,
    customerRemarks: s > 6 ? "Customer accepted the proposal and the payment schedule." : "",
  };
  order.value = s >= 5 ? price : order.value;
  order.applications = s >= 8 ? applicationsFor(o.id, s > 9 ? "Approved" : s === 9 ? "Submitted" : "Drafted") : [];
  order.subsidy = {
    eligible: res ? "Yes" : "No", scheme: res ? "Residential rooftop scheme (internal tracking)" : "Not applicable",
    amount: res ? Math.min(kw, 3) * 18000 : 0,
    status: s < 8 ? "Not started" : !res ? "Not started" : s === 8 ? "Under review" : s === 9 ? "Under review" : s >= 16 ? "Received" : s >= 12 ? "Disbursement awaited" : "Internally approved",
    notes: res ? "Tracked internally. Status is updated by the Admin team." : "Commercial and industrial systems do not qualify.",
  };
  order.peAvailable = s >= 9;
  const supplier = ["Helios Components", "Voltline Distributors", "Bright Rack Supplies"][hashN % 3];
  order.procurement = {
    status: s > 10 ? "Delivered" : s === 10 ? (hashN % 2 ? "In transit" : "PO issued") : "Not started",
    supplier: s >= 10 ? supplier : "", poRef: s >= 10 ? `PO-2026-${String(100 + (hashN % 800))}` : "",
    expectedDelivery: s >= 10 ? (s > 10 ? addDays(stamp, -20) : addDays(stamp, 4 + (hashN % 6))) : "",
    materials: s >= 7 ? materialsFor(o.id, kw) : [],
  };
  order.materialInspection = { status: s > 11 ? "Completed" : s === 11 ? "In progress" : "Not started", checklist: checklist(`${o.id}-mi`, MATERIAL_INSPECTION_ITEMS, s > 11 ? 5 : s === 11 ? 2 : 0) };
  order.installation = {
    status: s > 12 ? "Completed" : s === 12 ? "In progress" : "Not started",
    team: s >= 12 ? (hashN % 2 ? "Team A (Manoj Patil)" : "Team B (Farhan Sheikh)") : "",
    startDate: s >= 12 ? addDays(stamp, s > 12 ? -26 : -3) : "", endDate: s >= 12 ? addDays(stamp, s > 12 ? -22 : 2) : "",
    progress: s > 12 ? 100 : s === 12 ? 20 + (hashN % 6) * 12 : 0,
    checklist: checklist(`${o.id}-in`, INSTALL_ITEMS, s > 12 ? 5 : s === 12 ? 2 : 0),
    photos: s > 12 ? ["install-array.jpg", "install-inverter.jpg"] : s === 12 ? ["install-day1.jpg"] : [],
  };
  order.quality = {
    status: s > 13 ? "Passed" : "Not started", reworkNotes: "",
    checklist: checklist(`${o.id}-qc`, QUALITY_ITEMS, s > 13 ? 5 : 0),
  };
  order.commissioning = {
    status: s > 14 ? "Completed" : s === 14 ? "In progress" : "Not started",
    checklist: checklist(`${o.id}-cm`, COMMISSION_ITEMS, s > 14 ? 5 : s === 14 ? 2 : 0),
    meterStatus: s >= 16 ? "Grid synced" : s === 15 ? (hashN % 2 ? "Meter installed" : "Applied") : "Not applied",
    gridNotes: s >= 16 ? "Bi-directional meter installed and synced with the grid." : "",
  };
  order.handover = {
    status: closed || s > 17 ? "Completed" : s === 17 ? "In progress" : "Not started",
    checklist: checklist(`${o.id}-ho`, HANDOVER_ITEMS, closed || s > 17 ? 6 : s === 17 ? 3 : 0),
  };
  const documents = s >= 7 ? docsFor(o.id, stamp, s > 8 ? "verified" : s === 8 ? "mixed" : "required") : [];
  return { order, documents };
}
