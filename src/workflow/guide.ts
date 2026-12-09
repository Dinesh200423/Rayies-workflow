import type { Role } from "@/lib/types";

/** Plain-language help for every stage. The order page, the dashboards and the Help page all read this. */
export interface StageGuide {
  /** What this stage is, in one sentence. */
  what: string;
  /** What the owner does here, as a short instruction. */
  todo: string;
}

export const STAGE_GUIDE: Record<number, StageGuide> = {
  1: { what: "A customer has asked about solar. Sales collects the basics.", todo: "Check the customer and site details, then mark the enquiry completed. Reject it if the customer is not a fit." },
  2: { what: "The enquiry becomes a real order with a number.", todo: "Create the order and submit it to Technical." },
  3: { what: "An engineer visits the site to check the roof and the electrics.", todo: "Fill in the roof, shading and electrical details, attach photos, then submit the survey." },
  4: { what: "Technical decides if the site can take solar.", todo: "Record the verdict and the structure and load checks, then submit." },
  5: { what: "Technical sizes the system and prices it.", todo: "Enter system size, panels, inverter and price, then submit the proposal to Sales." },
  6: { what: "Sales takes the proposal to the customer.", todo: "Read the proposal, note the customer's answer, then approve it or send it back with remarks." },
  7: { what: "Admin creates the work order that starts the job.", todo: "Confirm the order details and mark the work order completed." },
  8: { what: "Admin collects the customer's papers and files the applications.", todo: "Upload each document, verify it or reject it with a reason, and record the applications." },
  9: { what: "Admin follows up on approvals and the subsidy.", todo: "Update the application and subsidy status, then mark this stage completed when approvals are in." },
  10: { what: "Product Execution buys the materials.", todo: "Enter the supplier, the purchase order and the delivery status. The stage can finish once it shows Delivered." },
  11: { what: "The delivered material is checked before it goes to site.", todo: "Tick every inspection item, then approve. Reject if material is damaged or wrong." },
  12: { what: "The team installs the system.", todo: "Set the team and dates, tick the checklist and update progress to 100%." },
  13: { what: "A second person checks the installation quality.", todo: "Tick the quality checklist, then approve. Reject to send it back for rework." },
  14: { what: "Technical tests the system and switches it on.", todo: "Complete the commissioning checklist, then mark it completed." },
  15: { what: "The electricity meter is installed and the system is connected to the grid.", todo: "Update the meter status until it shows Grid synced, then mark completed." },
  16: { what: "Admin completes the final paperwork.", todo: "Gather the final documents and mark this stage completed." },
  17: { what: "The system is handed over to the customer.", todo: "Tick the handover checklist. Completing it closes the order." },
  18: { what: "The order is closed. After-sales keeps in touch.", todo: "Nothing is required unless the customer calls. You can reassign the follow-up." },
};

export interface RoleGuide {
  title: string;
  summary: string;
  steps: string[];
}
export const ROLE_GUIDE: Record<Role, RoleGuide> = {
  sales: {
    title: "Sales",
    summary: "You bring in customers and take the proposal to them for a decision.",
    steps: [
      "Add a customer or a new enquiry from the Sales menu.",
      "Turn the enquiry into an order and submit it to Technical.",
      "When Technical sends the proposal back, open Proposal review and record the customer's answer.",
    ],
  },
  technical: {
    title: "Technical",
    summary: "You survey the site, decide if it works, design the system and switch it on at the end.",
    steps: [
      "Open Assigned orders to see what is waiting for you.",
      "Fill in the survey, feasibility and design pages in that order, and submit each one.",
      "After installation, come back for commissioning and the meter and grid steps.",
    ],
  },
  admin: {
    title: "Admin",
    summary: "You handle the paperwork: documents, applications, subsidy and handover.",
    steps: [
      "Open Documents, upload what the customer sent and verify each file.",
      "Record applications and subsidy status as they change.",
      "At the end, complete the final documents and the handover checklist. That closes the order.",
    ],
  },
  product_execution: {
    title: "Product Execution",
    summary: "You buy the materials, inspect them, install the system and check the quality.",
    steps: [
      "Orders appear here only after Admin finishes the documents.",
      "Work down the menu: Procurement, Material inspection, Installation, Quality control.",
      "If quality fails, the order goes back to Installation for rework.",
    ],
  },
  super_admin: {
    title: "Super Admin",
    summary: "You see everything. You manage people and can step in when work is stuck.",
    steps: [
      "Use the dashboard to spot late and stuck orders.",
      "Open Reports for the bigger picture and Users to manage accounts.",
      "If you must skip a stage, you need to give a reason. It is saved in the Audit log.",
    ],
  },
};

export const GLOSSARY: { term: string; meaning: string }[] = [
  { term: "Stage", meaning: "One step in the 18-step journey every order follows, from enquiry to after-sales." },
  { term: "Handoff", meaning: "When a stage is completed, the next team gets a task and a notification automatically." },
  { term: "Gate", meaning: "A check that must pass before a stage can be completed, for example all documents verified." },
  { term: "Revision", meaning: "Sending an order back one stage with a note about what to fix. The note is required." },
  { term: "Reject", meaning: "Stopping at a review stage because it failed. A reason is required." },
  { term: "Override", meaning: "Only Super Admin can skip a stage or act for another team. A reason is required and it is logged." },
  { term: "Reassign", meaning: "Giving the work to a different person in the same team." },
  { term: "Overdue", meaning: "A task whose due date has passed and is not completed." },
  { term: "Delayed order", meaning: "An open order that has gone past its target date." },
  { term: "Subsidy", meaning: "Government support tracked for information only. Money is never moved here." },
  { term: "Commissioning", meaning: "Testing the finished system and switching it on." },
  { term: "Grid sync", meaning: "Connecting the system to the electricity grid through a net meter." },
];
