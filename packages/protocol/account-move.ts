import type { SignInMethod } from "./account-devices-api.ts";

/** POST /api/account/move, from the PC's own window. Prepare persists intent before the window lists the PC. */
export interface AccountMoveRequest {
  readonly into: string;
  readonly stage?: "prepare" | "cancel";
  readonly provider?: SignInMethod;
  /** an automatic move names the account it saw gone: it moves the PC out of that account alone */
  readonly from?: string;
}
export type AccountMoveAnswer =
  | { readonly state: "prepare"; readonly pc: { readonly server_id: string; readonly public_key: string; readonly relay: string; readonly name?: string } }
  | { readonly state: "moved" | "sign_in"; readonly account: string }
  | AccountMoveAborted
  | { readonly state: "pending" };

export interface AccountMoveAborted {
  readonly state: "aborted";
  readonly account: string;
  readonly reason: "cancelled" | "relay_limit" | "list_account" | "listing_changed" | "binding_changed";
}

/** GET /api/account/move, from the PC's own window. */
export interface AccountMoveStatus {
  readonly into: string | null;
  readonly aborted?: AccountMoveAborted;
}
