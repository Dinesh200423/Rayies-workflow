import type { DocumentItem, Order } from "@/lib/types";

/** Stage-specific conditions that must hold before a stage can be marked completed. Null means clear. */
export function stageGate(order: Order, documents: DocumentItem[]): string | null {
  if (order.stage === 8) {
    const docs = documents.filter((d) => d.orderId === order.id && d.required);
    const open = docs.filter((d) => d.status !== "Verified").length;
    if (docs.length === 0) return "The document checklist is empty. Add the required documents first.";
    if (open > 0) return `${open} required document(s) are not verified yet.`;
  }
  if (order.stage === 10) {
    if (!order.procurement.supplier.trim() || !order.procurement.poRef.trim()) return "Add the supplier and PO reference before completing procurement.";
    if (order.procurement.status !== "Delivered") return "Procurement is not marked Delivered yet.";
  }
  if (order.stage === 11) {
    const left = order.materialInspection.checklist.filter((c) => !c.done).length;
    if (left > 0) return `${left} material inspection item(s) are still open.`;
  }
  if (order.stage === 12) {
    const left = order.installation.checklist.filter((c) => !c.done).length;
    if (left > 0) return `${left} installation checklist item(s) are still open.`;
    if (!order.installation.team.trim() || !order.installation.startDate || !order.installation.endDate) return "Choose the installation team and set the start and end dates.";
    if (order.installation.progress < 100) return `Installation progress is ${order.installation.progress}%. It must reach 100%.`;
  }
  if (order.stage === 13 && order.quality.status !== "Passed") return "Quality control has not passed yet. Complete the checklist and pass it, or send the order back for rework.";
  if (order.stage === 14) {
    const left = order.commissioning.checklist.filter((c) => !c.done).length;
    if (left > 0) return `${left} commissioning check(s) are still open.`;
  }
  if (order.stage === 17) {
    const left = order.handover.checklist.filter((c) => !c.done).length;
    if (left > 0) return `${left} handover checklist item(s) are still open.`;
  }
  return null;
}
