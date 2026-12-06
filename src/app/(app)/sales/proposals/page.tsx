"use client";
import { OrderWorkspace } from "@/components/orders/OrderWorkspace";
import { ProposalTab, CommentsPanel } from "@/components/orders/OrderTabs";

const inReview = (o: { stage: number; status: string }) => o.stage >= 5 && o.stage <= 7 && o.status !== "Cancelled";

export default function ProposalsPage() {
  return (
    <OrderWorkspace
      title="Proposal review" subtitle="Read the techno-commercial proposal, comment on it, then record the customer's decision or send it back to Technical."
      filter={inReview} emptyTitle="No proposals to review" emptyBody="Proposals appear here once Technical finishes the system design (stage 5)."
    >
      {(o) => (<><ProposalTab order={o} hideLink /><CommentsPanel order={o} /></>)}
    </OrderWorkspace>
  );
}
