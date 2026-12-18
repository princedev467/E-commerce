import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductById, getProductReviews, getProducts } from "@/lib/data";
import { discountPercent, formatINR } from "@/lib/format";
import AddToCartButton from "@/components/AddToCartButton";
import WishlistButton from "@/components/WishlistButton";
import ProductCard, { Stars } from "@/components/ProductCard";
import { PRODUCT_GRID_CLASS } from "@/components/ProductGrid";
import RecentlyViewed from "@/components/RecentlyViewed";
import RecentlyViewedTracker from "@/components/RecentlyViewedTracker";
import ProductShowcase from "@/components/ProductShowcase";
import { getProductGalleryImages } from "@/lib/product-gallery";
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
      const [productReviews, sameCategory] = await Promise.all([
        getProductReviews(productId),
        getProducts({ category: product.category }),
      ]);
      reviews = productReviews;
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
        <ProductShowcase
          images={getProductGalleryImages(product)}
          name={product.name}
          variants={product.colourVariants ?? []}
        />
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
          <p className="mt-6 flex flex-wrap items-center gap-3">
            <span className="text-3xl font-bold text-slate-900">
              {formatINR(product.priceInPaise)}
            </span>
            {discountPercent(
              product.priceInPaise,
              product.compareAtPriceInPaise
            ) !== null &&
              product.compareAtPriceInPaise && (
                <>
                  <span className="text-lg text-slate-400 line-through">
                    {formatINR(product.compareAtPriceInPaise)}
                  </span>
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-sm font-semibold text-white">
                    {discountPercent(
                      product.priceInPaise,
                      product.compareAtPriceInPaise
                    )}
                    % off
                  </span>
                </>
              )}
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
          <div className={PRODUCT_GRID_CLASS}>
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
