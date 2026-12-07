import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getWishlist } from "@/lib/data";
import WishlistList from "@/components/WishlistList";
import DbSetupNotice from "@/components/DbSetupNotice";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/wishlist");

  let items: Awaited<ReturnType<typeof getWishlist>> = [];
  try {
    items = await getWishlist(user.id);
  } catch (error) {
    return (
      <DbSetupNotice message={error instanceof Error ? error.message : undefined} />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My wishlist</h1>
        <p className="mt-1 text-sm text-slate-500">
          {items.length === 0
            ? "Products you save will show up here."
            : `${items.length} saved product${items.length === 1 ? "" : "s"}`}
        </p>
      </div>
      <WishlistList items={items} />
      <Link href="/products" className="inline-block text-sm font-medium text-indigo-600 hover:underline">
        ← Continue shopping
      </Link>
    </div>
  );
}
