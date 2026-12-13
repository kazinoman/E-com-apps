export interface WalletEntry {
  id: string;
  type: string;
  reversesEntryId: string | null;
  /** Signed BDT from the buyer's perspective. */
  balanceChangeBdt: number;
  /** ISO timestamp. */
  createdAt: string;
}

export interface Wallet {
  balanceBdt: number;
  /** Newest entries first. */
  entries: WalletEntry[];
}

export type WalletResponse = { data: Wallet };
export type WalletErrorResponse = { message?: string };
