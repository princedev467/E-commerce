import Link from "next/link";
import { getProducts, getCategories } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
import { PRODUCT_GRID_CLASS } from "@/components/ProductGrid";
import RecentlyViewed from "@/components/RecentlyViewed";
import DbSetupNotice from "@/components/DbSetupNotice";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let featured: Awaited<ReturnType<typeof getProducts>> = [];
  let categories: string[] = [];
  let dbError: string | null = null;
  try {
    [featured, categories] = await Promise.all([
      getProducts({ featuredOnly: true, sort: "rating" }),
      getCategories(),
    ]);
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Unknown error";
  }

  return (
    <div className="space-y-14">
      <section className="rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 px-6 py-14 text-center text-white sm:px-12">
        <h1 className="text-3xl font-bold sm:text-5xl">
          Everything you love, delivered to your door
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-indigo-100">
          Shop electronics, fashion, home essentials, fitness gear and books -
          with secure checkout, real reviews and fast, honest pricing in INR.
        </p>
        <Link
          href="/products"
          className="mt-8 inline-block rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 shadow hover:bg-indigo-50"
        >
          Start shopping
        </Link>
      </section>

      {dbError ? (
        <DbSetupNotice message={dbError} />
      ) : (
        <>
          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-900">Shop by category</h2>
            <div className="flex flex-wrap gap-3">
              {categories.map((category) => (
                <Link
                  key={category}
                  href={`/products?category=${encodeURIComponent(category)}`}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-indigo-500 hover:text-indigo-600"
                >
                  {category}
                </Link>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Featured products</h2>
              <Link href="/products" className="text-sm font-medium text-indigo-600 hover:underline">
                View all products →
              </Link>
            </div>
            {featured.length === 0 ? (
              <p className="text-slate-500">
                No featured products yet. Run <code>npm run db:seed</code> to load the catalogue.
              </p>
            ) : (
              <div className={PRODUCT_GRID_CLASS}>
                {featured.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>

          <RecentlyViewed />
        </>
      )}
    </div>
  );
}
