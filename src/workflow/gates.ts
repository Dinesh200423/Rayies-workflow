import type { DocumentItem, Order } from "@/lib/types";

/** Stage-specific conditions that must hold before a stage can be marked completed. Null means clear. */
export function stageGate(order: Order, documents: DocumentItem[]): string | null {
  if (order.stage === 8) {
    const docs = documents.filter((d) => d.orderId === order.id && d.required);
    const open = docs.filter((d) => d.status !== "Verified").length;
    if (docs.length === 0) return "The document checklist is empty. Add the required documents first.";
    if (open > 0) return `${open} required document(s) are not verified yet.`;
  }
  if (order.stage === 17) {
    const left = order.handover.checklist.filter((c) => !c.done).length;
    if (left > 0) return `${left} handover checklist item(s) are still open.`;
  }
  return null;
}
