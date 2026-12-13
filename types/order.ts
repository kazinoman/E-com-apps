/**
 * Orders as the backend renders them (`OrderView`, camelized by the response
 * interceptor). Money is whole taka — `PricingService.toTaka` is the single
 * rounding boundary and taka is never fractional, so nothing here is a float
 * to be formatted with decimals.
 */

export interface OrderItem {
  id: string;
  productId: string;
  skuExternalId: string | null;
  quantity: number;
  title: string;
  imageUrl: string | null;
  /** Opaque attribute bag — rendered as-is, never interpreted. */
  attributes: unknown;
  unitPriceBdt: number;
  lineTotalBdt: number;
  /** Air freight rate for this item, null before reconciliation. */
  freightRate: { code: string; name: string; bdtPerKg: number } | null;
  /** Actual measured weight, null until reconciled. */
  actualWeightKg: number | null;
}

export interface OrderPayment {
  id: string;
  method: string;
  status: string;
  amountBdt: number;
  gatewayTranId: string | null;
  gatewaySessionId: string | null;
  createdAt: string;
}

export interface OrderHistoryEvent {
  fromStatus: string | null;
  toStatus: string;
  /** Plain label from the backend; falls back to `statusLabel()`. */
  toStatusLabel?: string;
  reason: string | null;
  actor: string | null;
  at: string;
}

/** Every state the backend's order machine knows (`backend/src/modules/orders/order-state.ts`). */
export type OrderStatus =
  | "placed"
  | "confirmed"
  | "purchasing"
  | "purchased"
  | "vendor_shipped"
  | "china_warehouse"
  | "in_transit"
  | "bd_customs"
  | "bd_warehouse"
  | "awaiting_final_payment"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "closed"
  | "on_hold"
  | "cancelled";

export interface Reconciliation {
  actualWeightKg: number;
  freightBdt: number;
  balanceDueBdt: number;
  reconciledAt: string;
}

export interface Order {
  id: string;
  orderNo: string;
  status: OrderStatus | string;
  /** Plain label from the backend, e.g. "At China warehouse". */
  statusLabel?: string;
  paymentMethod: string;

  /**
   * The delivery address as it stood when the order was placed. It is a
   * snapshot, not a reference: editing the saved address later must not
   * rewrite where a past order went.
   */
  shipName: string;
  shipPhone: string;
  shipLine1: string;
  shipLine2: string | null;
  shipCity: string;
  shipDistrict: string | null;
  shipPostcode: string | null;
  shipCountry: string;

  itemsTotalBdt: number;
  shippingBdt: number;
  /** Fee for keeping the order in our warehouse past the free days (0 when none; older API omits it). */
  storageFeeBdt?: number;
  /** Shipping mode chosen at checkout: air (default) or sea. */
  shippingMode: "air" | "sea" | null;
  /** Advance percentage applied at checkout. */
  advancePct: number;
  /** Advance the buyer paid (or owes) at checkout. */
  advanceDueBdt: number;
  /** Total actually paid so far. */
  paidBdt: number;
  /** What the customer still owes right now (goods + freight once weighed − paid). */
  dueBdt: number;
  /** Filled once the parcel is weighed and freight is computed. */
  reconciliation: Reconciliation | null;
  grandTotalBdt: number;
  notes: string | null;

  /**
   * Merchant-entered shipment identity, null until they record one. Nothing
   * here is derived — no carrier is guessed and no delivery date is implied.
   */
  shippingCarrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;

  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  history?: OrderHistoryEvent[];
  payments?: OrderPayment[];
}

/** Statuses a shopper reads as finished. */
export const FINISHED_STATUSES = new Set(["delivered", "closed", "cancelled"]);

// Mirrors ORDER_STATUS_LABELS in the backend; used when a response has no label.
const STATUS_LABELS: Record<string, string> = {
  placed: "Order placed",
  confirmed: "Confirmed",
  purchasing: "Purchasing",
  purchased: "Purchased",
  vendor_shipped: "Shipped by vendor",
  china_warehouse: "At China warehouse",
  in_transit: "In transit",
  bd_customs: "At Bangladesh customs",
  bd_warehouse: "At Bangladesh warehouse",
  awaiting_final_payment: "Awaiting final payment",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  closed: "Closed",
  on_hold: "On hold",
  cancelled: "Cancelled",
};

export const statusLabel = (status: string) => STATUS_LABELS[status] ?? status;

/** Whole taka, no decimals. */
export const taka = (amount?: number | null) => `৳${(amount ?? 0).toLocaleString()}`;
