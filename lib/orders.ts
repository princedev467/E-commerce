/**
 * Order statuses, shared by the database enum (db/schema.ts), the admin
 * order-management API and the admin UI so the list exists exactly once.
 */
export const ORDER_STATUSES = [
  "pending",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" &&
    (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

/**
 * Customer-facing tracking steps, in fulfilment order. "cancelled" is not
 * a step — a cancelled order shows a cancelled notice instead of a
 * progress timeline. The database stores only the current status (plus
 * the placed date), so tracking shows which step the order has reached
 * and never invents a date for a step.
 */
export const ORDER_TRACKING_STEPS = [
  {
    status: "pending",
    label: "Order placed",
    description: "We have received your order and it is being confirmed.",
  },
  {
    status: "paid",
    label: "Payment confirmed",
    description: "Payment is confirmed and your order is being prepared.",
  },
  {
    status: "shipped",
    label: "Shipped",
    description: "Your order is on its way to the delivery address below.",
  },
  {
    status: "delivered",
    label: "Delivered",
    description: "Your order has been delivered. Thank you for shopping with us.",
  },
] as const satisfies ReadonlyArray<{
  status: Exclude<OrderStatus, "cancelled">;
  label: string;
  description: string;
}>;

/** Shared badge label/style for an order status (orders, buyer, tracking). */
export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClassName: string }
> = {
  pending: { label: "Pending", badgeClassName: "bg-amber-100 text-amber-800" },
  paid: { label: "Paid", badgeClassName: "bg-emerald-100 text-emerald-800" },
  shipped: { label: "Shipped", badgeClassName: "bg-sky-100 text-sky-800" },
  delivered: {
    label: "Delivered",
    badgeClassName: "bg-indigo-100 text-indigo-800",
  },
  cancelled: { label: "Cancelled", badgeClassName: "bg-red-100 text-red-800" },
};

/**
 * Index of the tracking step an order has reached, or -1 when cancelled.
 * Cash-on-delivery orders stay "pending" until shipped, so a pending COD
 * order correctly shows only the first step as current.
 */
export function orderTrackingStepIndex(status: OrderStatus): number {
  return ORDER_TRACKING_STEPS.findIndex((step) => step.status === status);
}

/** One-line summary of where an order is, for lists and the tracking page. */
export function orderTrackingSummary(status: OrderStatus): string {
  if (status === "cancelled") return "This order was cancelled.";
  const index = orderTrackingStepIndex(status);
  const step = ORDER_TRACKING_STEPS[index];
  if (!step) return "";
  return index === ORDER_TRACKING_STEPS.length - 1
    ? step.description
    : `Step ${index + 1} of ${ORDER_TRACKING_STEPS.length}: ${step.label}. ${step.description}`;
}
