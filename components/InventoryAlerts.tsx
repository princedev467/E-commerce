"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  daysOfCoverLabel,
  SALES_WINDOW_DAYS,
  SEVERITY_LABELS,
  type InventoryReport,
  type InventoryRow,
  type InventorySeverity,
} from "@/lib/inventory";
import { LOW_STOCK_THRESHOLD } from "@/lib/stock";
import { formatINR } from "@/lib/format";

/**
 * Admin inventory / low-stock alerts: every out-of-stock and low-stock
 * product (shared threshold from lib/stock), most urgent first, with
 * recent sales, estimated days of cover, a suggested restock quantity
 * and a one-click restock that adds units atomically via
 * PATCH /api/admin/inventory. All values come from the database report
 * built in lib/inventory-data.
 */

type Filter = "alerts" | "critical" | "low" | "all";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "alerts", label: "Needs attention" },
  { key: "critical", label: "Out of stock" },
  { key: "low", label: "Low stock" },
  { key: "all", label: "All products" },
];

const SEVERITY_BADGE: Record<InventorySeverity, string> = {
  critical: "bg-red-100 text-red-700",
  urgent: "bg-orange-100 text-orange-700",
  warning: "bg-amber-100 text-amber-700",
  healthy: "bg-emerald-100 text-emerald-700",
};

function matches(row: InventoryRow, filter: Filter): boolean {
  switch (filter) {
    case "critical":
      return row.severity === "critical";
    case "low":
      return row.severity === "urgent" || row.severity === "warning";
    case "all":
      return true;
    default:
      return row.severity !== "healthy";
  }
}

export default function InventoryAlerts({ report }: { report: InventoryReport }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("alerts");
  const [search, setSearch] = useState("");
  const [units, setUnits] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return report.rows.filter(
      (row) =>
        matches(row, filter) &&
        (!q ||
          row.name.toLowerCase().includes(q) ||
          row.category.toLowerCase().includes(q) ||
          (row.sellerName ?? "").toLowerCase().includes(q))
    );
  }, [report.rows, filter, search]);

  async function restock(row: InventoryRow) {
    const addUnits = Number(units[row.id] ?? row.suggestedRestock);
    if (!Number.isInteger(addUnits) || addUnits < 1) {
      setError(`Enter at least 1 unit to restock “${row.name}”.`);
      return;
    }
    setBusyId(row.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: row.id, addUnits }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        setError(payload?.error ?? "Restock failed. Please try again.");
        return;
      }
      setNotice(
        `Restocked “${row.name}” by ${addUnits} unit(s) — stock is now ${payload.product.stock}.`
      );
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-8" aria-label="Inventory alerts">
      <h2 className="text-lg font-bold text-slate-900">Inventory alerts</h2>
      <p className="mt-1 text-sm text-slate-500">
        Out-of-stock and low-stock products (low = {LOW_STOCK_THRESHOLD} or
        fewer units), most urgent first. Days of cover and the restock
        suggestion use units sold in the last {SALES_WINDOW_DAYS} days,
        excluding cancelled orders.
      </p>

      {report.alerts.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          All {report.totalProducts} product(s) are healthy — nothing is out
          of stock or running low. {report.totalUnits} unit(s) in stock,
          worth {formatINR(report.inventoryValueInPaise)} at selling prices.
        </p>
      ) : (
        <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span className="font-bold">
            {report.alerts.length} product(s) need attention:
          </span>{" "}
          {report.outOfStockCount} out of stock, {report.lowStockCount} low
          stock. Restocking every suggestion adds stock worth{" "}
          {formatINR(report.suggestedRestockValueInPaise)} at selling prices.{" "}
          {report.healthyCount} product(s) healthy, {report.totalUnits}{" "}
          unit(s) in stock worth {formatINR(report.inventoryValueInPaise)}.
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${
              filter === f.key
                ? "bg-indigo-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:border-indigo-500"
            }`}
          >
            {f.label}
          </button>
        ))}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product, category or seller"
          aria-label="Search inventory"
          className="min-w-56 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Seller</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Stock</th>
              <th className="px-4 py-3 font-semibold">
                Sold ({SALES_WINDOW_DAYS} days)
              </th>
              <th className="px-4 py-3 font-semibold">Days of cover</th>
              <th className="px-4 py-3 font-semibold">Stock value</th>
              <th className="px-4 py-3 font-semibold">Restock</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">
                  <span className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={row.imageUrl}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <span>
                      <Link
                        href={`/products/${row.id}`}
                        className="font-medium text-slate-800 hover:text-indigo-700"
                      >
                        {row.name}
                      </Link>
                      <span className="block text-xs text-slate-400">
                        {row.category} · {formatINR(row.priceInPaise)}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">
                  {row.sellerName ?? "Store product"}
                  {row.sellerEmail && (
                    <span className="block text-xs text-slate-400">
                      {row.sellerEmail}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${SEVERITY_BADGE[row.severity]}`}
                  >
                    {SEVERITY_LABELS[row.severity]}
                  </span>
                </td>
                <td
                  className={`px-4 py-3 font-bold ${
                    row.severity === "healthy"
                      ? "text-slate-700"
                      : "text-red-600"
                  }`}
                >
                  {row.stock}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {row.unitsSoldInWindow}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {daysOfCoverLabel(row)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {formatINR(row.stockValueInPaise)}
                </td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      aria-label={`Units to add to ${row.name}`}
                      value={units[row.id] ?? String(row.suggestedRestock || "")}
                      placeholder="Units"
                      onChange={(e) =>
                        setUnits((prev) => ({ ...prev, [row.id]: e.target.value }))
                      }
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void restock(row)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {busyId === row.id ? "Restocking…" : "Restock"}
                    </button>
                  </span>
                  {row.suggestedRestock > 0 && (
                    <span className="mt-1 block text-xs text-slate-400">
                      Suggested +{row.suggestedRestock}
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                  No products match this view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
