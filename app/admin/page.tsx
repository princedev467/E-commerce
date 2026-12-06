import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import AdminProductManager from "@/components/AdminProductManager";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/admin");
  if (user.role !== "admin") redirect("/");

  const db = getDb();
  const allProducts = await db.select().from(products).orderBy(products.id);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Admin - Product management</h1>
      <p className="mt-1 text-sm text-slate-500">
        Signed in as {user.email} (admin). Create, edit and delete products below.
      </p>
      <div className="mt-6">
        <AdminProductManager products={allProducts} />
      </div>
    </div>
  );
}
