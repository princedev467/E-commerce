import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductById, getProductReviews, getProducts } from "@/lib/data";
import { formatINR } from "@/lib/format";
import AddToCartButton from "@/components/AddToCartButton";
import WishlistButton from "@/components/WishlistButton";
import ProductCard, { Stars } from "@/components/ProductCard";
import RecentlyViewed from "@/components/RecentlyViewed";
import RecentlyViewedTracker from "@/components/RecentlyViewedTracker";
import ReviewForm from "@/components/ReviewForm";
import DbSetupNotice from "@/components/DbSetupNotice";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();

  let product: Awaited<ReturnType<typeof getProductById>> = null;
  let reviews: Awaited<ReturnType<typeof getProductReviews>> = [];
  let related: Awaited<ReturnType<typeof getProducts>> = [];
  try {
    product = await getProductById(productId);
    if (product) {
      reviews = await getProductReviews(productId);
      const sameCategory = await getProducts({ category: product.category });
      related = sameCategory.filter((p) => p.id !== productId).slice(0, 3);
    }
  } catch (error) {
    return (
      <DbSetupNotice message={error instanceof Error ? error.message : undefined} />
    );
  }

  if (!product) notFound();

  return (
    <div className="space-y-12">
      <RecentlyViewedTracker product={product} />
      <Link href="/products" className="text-sm font-medium text-indigo-600 hover:underline">
        ← Back to products
      </Link>

      <div className="grid gap-10 md:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-slate-100">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            priority
          />
        </div>
        <div>
          <span className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
            {product.category}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{product.name}</h1>
          <div className="mt-3 flex items-center gap-2">
            <Stars rating={product.averageRating} />
            <span className="text-sm text-slate-500">
              {product.averageRating > 0
                ? `${product.averageRating.toFixed(1)} · ${product.reviewCount} review${product.reviewCount === 1 ? "" : "s"}`
                : "No reviews yet"}
            </span>
          </div>
          <p className="mt-5 leading-relaxed text-slate-600">{product.description}</p>
          <p className="mt-6 text-3xl font-bold text-slate-900">
            {formatINR(product.priceInPaise)}
          </p>
          <p className={`mt-2 text-sm font-medium ${product.stock > 0 ? "text-emerald-600" : "text-red-600"}`}>
            {product.stock > 0 ? `In stock (${product.stock} available)` : "Out of stock"}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <AddToCartButton product={product} />
            <WishlistButton productId={product.id} showLabel />
          </div>
        </div>
      </div>

      <section>
        <h2 className="text-xl font-bold text-slate-900">
          Reviews & ratings
        </h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-slate-500">No reviews yet - be the first to review this product.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {reviews.map((review) => (
              <li key={review.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">{review.userName}</span>
                  <span className="text-xs text-slate-400">
                    {new Date(review.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <div className="mt-1"><Stars rating={review.rating} /></div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{review.comment}</p>
              </li>
            ))}
          </ul>
        )}
        <ReviewForm productId={product.id} />
      </section>

      {related.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl font-bold text-slate-900">Related products</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed excludeId={product.id} />
    </div>
  );
}
