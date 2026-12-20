import { DownloadIcon } from "@/components/icons";

/**
 * Shared "Download invoice" link (order history + tracking page).
 * The PDF itself is generated server-side by
 * GET /api/orders/[id]/invoice from the order's live database row.
 */
export default function DownloadInvoiceButton({
  orderId,
  variant = "outline",
}: {
  orderId: number;
  variant?: "outline" | "solid";
}) {
  const className =
    variant === "solid"
      ? "inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 font-medium text-white hover:bg-indigo-700"
      : "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-1.5 font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700";
  return (
    <a
      href={`/api/orders/${orderId}/invoice`}
      download
      className={className}
      aria-label={`Download invoice for order ${orderId} as PDF`}
    >
      <DownloadIcon className="h-4 w-4" />
      Invoice
    </a>
  );
}
