// workers/handlers/index.ts
import { handleFranchiseApproved } from "./franchise-approved";

export type EventHandler = (payload: Record<string, unknown>) => Promise<void>;

export const HANDLERS: Record<string, EventHandler> = {
  "franchise.approved": handleFranchiseApproved,
  // Phase 5: "certificate.issued", "price.updated", "wallet.recharged"
};
