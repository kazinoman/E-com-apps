export type ReturnStatus =
  | "requested"
  | "approved"
  | "rejected"
  | "collected"
  | "received"
  | "refunded"
  | "closed";

export type RefundMethod = "wallet" | "bkash" | "nagad" | "bank" | "cash";

export interface OrderReturn {
  id: string;
  status: ReturnStatus;
  reason: string;
  reviewNote: string | null;
  refundAmountBdt: number | null;
  refundMethod: RefundMethod | null;
  items: {
    orderItemId: string;
    quantity: number;
    orderItem: { titleSnap: string };
  }[];
}

// The response envelope wraps the list directly, or one return on creation.
export type ReturnResponse<T extends OrderReturn | OrderReturn[]> = { data: T };
export type ReturnErrorResponse = { message?: string };

export interface ReturnRequest {
  items: { orderItemId: string; quantity: number }[];
  reason: string;
}
