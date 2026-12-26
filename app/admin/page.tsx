import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { getAdminOverview, getCategories } from "@/lib/data";
import { getAdminManagement } from "@/lib/admin-management";
import { getInventoryReport } from "@/lib/inventory-data";
import { formatINR } from "@/lib/format";
import AdminProductManager from "@/components/AdminProductManager";
import AdminManagement from "@/components/AdminManagement";
import InventoryAlerts from "@/components/InventoryAlerts";
import { PanelHeader, PanelLink, StatCard } from "@/components/Panel";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/admin");
  if (normalizeRole(user.role) !== "admin") redirect("/");

  const db = getDb();
  const [allProducts, overview, categories, management, inventory] = await Promise.all([
    db.select().from(products).orderBy(products.id),
    getAdminOverview(),
    getCategories(),
    getAdminManagement(),
    getInventoryReport(),
  ]);
  const { usersByRole } = overview;

  return (
    <div>
      <PanelHeader role="admin" title="Admin dashboard" email={user.email}>
        <div className="flex gap-3">
          <PanelLink href="/products">View storefront</PanelLink>
          <PanelLink href="/account">Account</PanelLink>
        </div>
      </PanelHeader>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={String(usersByRole.buyer + usersByRole.seller + usersByRole.admin)}
          hint={`${usersByRole.buyer} buyers · ${usersByRole.seller} sellers · ${usersByRole.admin} admin`}
        />
        <StatCard label="Products" value={String(overview.productCount)} hint={`${overview.couponCount} coupon(s)`} />
        <StatCard label="Orders" value={String(overview.orderCount)} />
        <StatCard label="Revenue" value={formatINR(overview.revenueInPaise)} hint="Excludes cancelled orders" />
      </div>

      <InventoryAlerts report={inventory} />

      <AdminManagement data={management} currentAdminId={user.id} />

      <h2 className="mt-8 text-lg font-bold text-slate-900">Product management</h2>
      <p className="mt-1 text-sm text-slate-500">
        Create, edit and delete any product below, including sellers&apos; products.
      </p>
      <div className="mt-4">
        <AdminProductManager products={allProducts} categories={categories} />
      </div>
    </div>
  );
}
