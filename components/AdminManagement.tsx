"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type {
  AdminCouponRow,
  AdminManagement as AdminManagementData,
  AdminUserRow,
} from "@/lib/admin-management";
import { formatINR } from "@/lib/format";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orders";
import { ROLE_LABELS, type Role } from "@/lib/roles";

/**
 * Admin management (below the store overview, above product management):
 * per-seller revenue, user/seller roles (approve = buyer -> seller,
 * disable = seller -> buyer), order statuses and coupons. Every value is
 * database-driven; mutations go through the /api/admin/* routes and the
 * page refreshes from the server afterwards.
 */

const inputClass =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";
const smallButton =
  "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-500 disabled:opacity-50";

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
      {children}
    </p>
  );
}

function couponDiscount(coupon: AdminCouponRow): string {
  return coupon.discountType === "percent"
    ? `${coupon.discountValue}% off${coupon.maxDiscountInPaise ? ` (max ${formatINR(coupon.maxDiscountInPaise)})` : ""}`
    : `${formatINR(coupon.discountValue)} off`;
}

export default function AdminManagement({
  data,
  currentAdminId,
}: {
  data: AdminManagementData;
  currentAdminId: number;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [couponForm, setCouponForm] = useState({
    code: "",
    description: "",
    discountType: "percent" as "percent" | "flat",
    discountValue: "",
    minOrderRupees: "",
    maxDiscountRupees: "",
    maxUses: "",
    expiresAt: "",
  });

  async function call(url: string, init: RequestInit, success: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "Content-Type": "application/json" },
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        setError(payload?.error ?? "Request failed. Please try again.");
        return false;
      }
      setNotice(success);
      router.refresh();
      return true;
    } catch {
      setError("Network error. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function changeRole(user: AdminUserRow, role: Role, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    void call(
      "/api/admin/users",
      { method: "PUT", body: JSON.stringify({ userId: user.id, role }) },
      `${user.name} is now a ${ROLE_LABELS[role].toLowerCase()}.`
    );
  }

  function roleActions(user: AdminUserRow) {
    if (user.id === currentAdminId) {
      return <span className="text-xs text-slate-400">You</span>;
    }
    return (
      <div className="flex flex-wrap gap-2">
        {user.role === "buyer" && (
          <button
            type="button"
            disabled={busy}
            className={smallButton}
            onClick={() => changeRole(user, "seller")}
          >
            Approve as seller
          </button>
        )}
        {user.role === "seller" && (
          <button
            type="button"
            disabled={busy}
            className={smallButton}
            onClick={() =>
              changeRole(
                user,
                "buyer",
                `Disable seller ${user.name}? They become a buyer and lose the seller panel; their ${user.productCount} product(s) stay listed and you can still manage them below.`
              )
            }
          >
            Disable seller
          </button>
        )}
        {user.role !== "admin" ? (
          <button
            type="button"
            disabled={busy}
            className={smallButton}
            onClick={() =>
              changeRole(user, "admin", `Make ${user.name} an admin with full store access?`)
            }
          >
            Make admin
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            className={smallButton}
            onClick={() =>
              changeRole(user, "buyer", `Remove admin access from ${user.name}?`)
            }
          >
            Remove admin
          </button>
        )}
      </div>
    );
  }

  const visibleUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.includes(q)
    );
  }, [data.users, userSearch]);

  async function createCoupon(event: FormEvent) {
    event.preventDefault();
    const body: Record<string, unknown> = {
      code: couponForm.code,
      description: couponForm.description,
      discountType: couponForm.discountType,
      discountValue: Number(couponForm.discountValue),
    };
    if (couponForm.minOrderRupees) body.minOrderRupees = Number(couponForm.minOrderRupees);
    if (couponForm.discountType === "percent" && couponForm.maxDiscountRupees) {
      body.maxDiscountRupees = Number(couponForm.maxDiscountRupees);
    }
    if (couponForm.maxUses) body.maxUses = Number(couponForm.maxUses);
    if (couponForm.expiresAt) body.expiresAt = couponForm.expiresAt;
    const ok = await call(
      "/api/admin/coupons",
      { method: "POST", body: JSON.stringify(body) },
      `Coupon ${couponForm.code.trim().toUpperCase()} created.`
    );
    if (ok) {
      setCouponForm({
        code: "",
        description: "",
        discountType: "percent",
        discountValue: "",
        minOrderRupees: "",
        maxDiscountRupees: "",
        maxUses: "",
        expiresAt: "",
      });
    }
  }

  const statusSummary = ORDER_STATUSES.filter((s) => data.ordersByStatus[s] > 0)
    .map((s) => `${data.ordersByStatus[s]} ${s}`)
    .join(" · ");

  return (
    <div>
      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {notice}
        </p>
      )}

      <Section
        title="Revenue by seller"
        hint={`Item revenue ${formatINR(data.itemRevenueInPaise)} across all sellers and store products, excluding cancelled orders. Sorted by revenue.`}
      >
        {data.sellerRevenue.length === 0 ? (
          <Empty>No sellers or products yet.</Empty>
        ) : (
          <Table head={["Seller", "Products", "Units sold", "Orders", "Revenue"]}>
            {data.sellerRevenue.map((row) => (
              <tr key={row.sellerId ?? "store"} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">
                  <span className="font-semibold text-slate-900">{row.sellerName}</span>
                  {row.sellerEmail && (
                    <span className="block text-xs text-slate-400">{row.sellerEmail}</span>
                  )}
                </td>
                <td className="px-4 py-3">{row.productCount}</td>
                <td className="px-4 py-3">{row.unitsSold}</td>
                <td className="px-4 py-3">{row.orderCount}</td>
                <td className="px-4 py-3 font-bold text-slate-900">
                  {formatINR(row.revenueInPaise)}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section
        title="Users & sellers"
        hint="Approve a buyer as a seller, disable a seller (back to buyer — their products stay listed for you to manage), or manage admin access. You cannot change your own role."
      >
        <input
          type="search"
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          placeholder="Search name, email or role…"
          aria-label="Search users"
          className={`${inputClass} mb-3 w-full sm:max-w-sm`}
        />
        {visibleUsers.length === 0 ? (
          <Empty>No users match “{userSearch}”.</Empty>
        ) : (
          <Table head={["User", "Role", "Products / sales", "Orders / spent", "Actions"]}>
            {visibleUsers.map((user) => (
              <tr key={user.id} className="border-b border-slate-100 align-top last:border-0">
                <td className="px-4 py-3">
                  <span className="font-semibold text-slate-900">{user.name}</span>
                  <span className="block text-xs text-slate-400">
                    {user.email} · joined{" "}
                    {new Date(user.createdAt).toLocaleDateString("en-IN")}
                  </span>
                  {user.productNames.length > 0 && (
                    <span className="mt-1 block max-w-xs text-xs text-slate-500">
                      {user.productNames.join(", ")}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-800">
                    {ROLE_LABELS[user.role]}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {user.productCount > 0
                    ? `${user.productCount} product(s), ${user.stockUnits} in stock · ${formatINR(user.sellerRevenueInPaise)} from ${user.unitsSold} unit(s)`
                    : "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {user.buyerOrderCount > 0
                    ? `${user.buyerOrderCount} order(s) · ${formatINR(user.buyerSpentInPaise)}`
                    : "—"}
                </td>
                <td className="px-4 py-3">{roleActions(user)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section
        title="Orders"
        hint={`Latest ${data.orders.length} order(s)${statusSummary ? ` — ${statusSummary} in total` : ""}. Change a status and the buyer sees it in their order history.`}
      >
        {data.orders.length === 0 ? (
          <Empty>No orders yet.</Empty>
        ) : (
          <Table head={["Order", "Buyer", "Items", "Total", "Status"]}>
            {data.orders.map((order) => (
              <tr key={order.id} className="border-b border-slate-100 align-top last:border-0">
                <td className="px-4 py-3">
                  <span className="font-semibold text-slate-900">#{order.id}</span>
                  <span className="block text-xs text-slate-400">
                    {new Date(order.createdAt).toLocaleString("en-IN")}
                  </span>
                  <span className="block text-xs capitalize text-slate-400">
                    {order.paymentMethod} · {order.paymentStatus}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {order.buyerName}
                  <span className="block text-xs text-slate-400">
                    {order.buyerEmail} · {order.shippingCity}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {order.itemCount} item(s), {order.units} unit(s)
                  {order.couponCode && (
                    <span className="block text-xs text-emerald-700">
                      {order.couponCode} · saved {formatINR(order.discountInPaise)}
                    </span>
                  )}
                  {(order.giftWrap || order.giftMessage) && (
                    <span className="block text-xs font-medium text-pink-700">
                      {order.giftWrap ? "Gift wrap" : "Gift message"}
                      {order.giftMessage ? `: "${order.giftMessage}"` : ""}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-bold text-slate-900">
                  {formatINR(order.totalInPaise)}
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Status for order ${order.id}`}
                    value={order.status}
                    disabled={busy}
                    className={`${inputClass} capitalize`}
                    onChange={(e) =>
                      void call(
                        "/api/admin/orders",
                        {
                          method: "PUT",
                          body: JSON.stringify({
                            orderId: order.id,
                            status: e.target.value as OrderStatus,
                          }),
                        },
                        `Order #${order.id} is now ${e.target.value}.`
                      )
                    }
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status} className="capitalize">
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section
        title="Coupons"
        hint="Create discount codes, switch them on or off, or delete them. Checkout re-validates every code server-side."
      >
        <form
          onSubmit={createCoupon}
          className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="text-sm text-slate-600">
            Code
            <input
              required
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
              placeholder="FESTIVE15"
              className={`${inputClass} mt-1 w-full uppercase`}
            />
          </label>
          <label className="text-sm text-slate-600">
            Description
            <input
              required
              value={couponForm.description}
              onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
              placeholder="15% off festive orders"
              className={`${inputClass} mt-1 w-full`}
            />
          </label>
          <label className="text-sm text-slate-600">
            Type
            <select
              value={couponForm.discountType}
              onChange={(e) =>
                setCouponForm({
                  ...couponForm,
                  discountType: e.target.value as "percent" | "flat",
                })
              }
              className={`${inputClass} mt-1 w-full`}
            >
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat amount (₹)</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            {couponForm.discountType === "percent" ? "Percent off" : "Amount off (₹)"}
            <input
              required
              type="number"
              min="1"
              max={couponForm.discountType === "percent" ? "100" : undefined}
              value={couponForm.discountValue}
              onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
              className={`${inputClass} mt-1 w-full`}
            />
          </label>
          <label className="text-sm text-slate-600">
            Minimum order (₹, optional)
            <input
              type="number"
              min="0"
              value={couponForm.minOrderRupees}
              onChange={(e) => setCouponForm({ ...couponForm, minOrderRupees: e.target.value })}
              className={`${inputClass} mt-1 w-full`}
            />
          </label>
          {couponForm.discountType === "percent" && (
            <label className="text-sm text-slate-600">
              Max discount (₹, optional)
              <input
                type="number"
                min="1"
                value={couponForm.maxDiscountRupees}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, maxDiscountRupees: e.target.value })
                }
                className={`${inputClass} mt-1 w-full`}
              />
            </label>
          )}
          <label className="text-sm text-slate-600">
            Max uses (optional)
            <input
              type="number"
              min="1"
              value={couponForm.maxUses}
              onChange={(e) => setCouponForm({ ...couponForm, maxUses: e.target.value })}
              className={`${inputClass} mt-1 w-full`}
            />
          </label>
          <label className="text-sm text-slate-600">
            Expires (optional)
            <input
              type="date"
              value={couponForm.expiresAt}
              onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
              className={`${inputClass} mt-1 w-full`}
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Create coupon
            </button>
          </div>
        </form>

        {data.coupons.length === 0 ? (
          <Empty>No coupons yet. Create the first one above.</Empty>
        ) : (
          <Table head={["Code", "Discount", "Rules", "Used", "State", "Actions"]}>
            {data.coupons.map((coupon) => (
              <tr key={coupon.id} className="border-b border-slate-100 align-top last:border-0">
                <td className="px-4 py-3">
                  <span className="font-bold text-slate-900">{coupon.code}</span>
                  <span className="block text-xs text-slate-400">{coupon.description}</span>
                </td>
                <td className="px-4 py-3 text-slate-600">{couponDiscount(coupon)}</td>
                <td className="px-4 py-3 text-slate-600">
                  {coupon.minOrderInPaise > 0
                    ? `Min order ${formatINR(coupon.minOrderInPaise)}`
                    : "No minimum"}
                  {coupon.expiresAt && (
                    <span className="block text-xs text-slate-400">
                      Expires {new Date(coupon.expiresAt).toLocaleDateString("en-IN")}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {coupon.usedCount}
                  {coupon.maxUses !== null ? ` / ${coupon.maxUses}` : ""}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      coupon.active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {coupon.active ? "Active" : "Off"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      className={smallButton}
                      onClick={() =>
                        void call(
                          "/api/admin/coupons",
                          {
                            method: "PUT",
                            body: JSON.stringify({
                              couponId: coupon.id,
                              active: !coupon.active,
                            }),
                          },
                          `Coupon ${coupon.code} ${coupon.active ? "switched off" : "switched on"}.`
                        )
                      }
                    >
                      {coupon.active ? "Switch off" : "Switch on"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className={smallButton}
                      onClick={() => {
                        if (window.confirm(`Delete coupon ${coupon.code}?`)) {
                          void call(
                            `/api/admin/coupons?id=${coupon.id}`,
                            { method: "DELETE" },
                            `Coupon ${coupon.code} deleted.`
                          );
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
    </div>
  );
}
