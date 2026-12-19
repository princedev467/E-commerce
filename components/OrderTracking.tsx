import {
  ORDER_STATUS_META,
  ORDER_TRACKING_STEPS,
  orderTrackingStepIndex,
  type OrderStatus,
} from "@/lib/orders";
import { CheckIcon, TruckIcon, XIcon } from "@/components/icons";

/** Shared order-status badge (order history, buyer panel, tracking page). */
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClassName}`}
    >
      {meta.label}
    </span>
  );
}

/**
 * Order tracking timeline derived from the order's current status in the
 * database. Steps before the current one are complete, the current step
 * is highlighted, later steps are upcoming. Only the placed date is
 * known, so it is shown on the first step and no other dates are invented.
 */
export function OrderTrackingTimeline({
  status,
  placedAt,
  compact = false,
}: {
  status: OrderStatus;
  placedAt?: Date | string;
  compact?: boolean;
}) {
  if (status === "cancelled") {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
        <XIcon className="h-4 w-4 shrink-0" />
        This order was cancelled and will not be delivered.
      </p>
    );
  }

  const currentIndex = orderTrackingStepIndex(status);

  return (
    <ol
      aria-label={`Order progress: ${ORDER_TRACKING_STEPS[currentIndex]?.label ?? status}`}
      className={
        compact
          ? "flex items-start"
          : "grid gap-0 sm:grid-cols-4"
      }
    >
      {ORDER_TRACKING_STEPS.map((step, index) => {
        const complete = index < currentIndex;
        const current = index === currentIndex;
        const reached = complete || current;
        return (
          <li
            key={step.status}
            aria-current={current ? "step" : undefined}
            className={`relative flex-1 ${compact ? "pr-2 last:pr-0" : "pb-6 pl-10 last:pb-0 sm:pb-0 sm:pl-0 sm:pr-4 sm:last:pr-0"}`}
          >
            {/* Connector to the next step */}
            {index < ORDER_TRACKING_STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={
                  compact
                    ? `absolute left-5 right-0 top-2.5 h-0.5 ${complete ? "bg-indigo-600" : "bg-slate-200"}`
                    : `absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5 sm:left-6 sm:top-[11px] sm:h-0.5 sm:w-[calc(100%-1.5rem)] ${complete ? "bg-indigo-600" : "bg-slate-200"}`
                }
              />
            )}
            <span
              className={`relative z-10 flex shrink-0 items-center justify-center rounded-full ${
                compact ? "h-5 w-5" : "absolute left-0 top-0 h-6 w-6 sm:relative"
              } ${
                complete
                  ? "bg-indigo-600 text-white"
                  : current
                    ? "bg-indigo-600 text-white ring-4 ring-indigo-100"
                    : "bg-slate-200 text-slate-400"
              }`}
            >
              {complete ? (
                <CheckIcon className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
              ) : current && step.status === "shipped" ? (
                <TruckIcon className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
              ) : (
                <span
                  className={`rounded-full bg-current ${compact ? "h-1.5 w-1.5" : "h-2 w-2"}`}
                />
              )}
            </span>
            <span
              className={`block ${compact ? "mt-1.5 text-[11px] leading-tight" : "text-sm"} ${
                reached ? "font-semibold text-slate-900" : "text-slate-400"
              }`}
            >
              {step.label}
            </span>
            {!compact && (
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                {index === 0 && placedAt
                  ? `${new Date(placedAt).toLocaleString("en-IN")} · ${step.description}`
                  : step.description}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
