import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductById, getProductReviews, getRelatedProducts } from "@/lib/data";
import { discountPercent, formatINR } from "@/lib/format";
import AddToCartButton from "@/components/AddToCartButton";
import WishlistButton from "@/components/WishlistButton";
import CompareButton from "@/components/CompareButton";
import ProductCard, { Stars } from "@/components/ProductCard";
import { PRODUCT_GRID_CLASS } from "@/components/ProductGrid";
import RecentlyViewed from "@/components/RecentlyViewed";
import RecentlyViewedTracker from "@/components/RecentlyViewedTracker";
import ProductShowcase from "@/components/ProductShowcase";
import { getProductGalleryImages } from "@/lib/product-gallery";
import ReviewForm from "@/components/ReviewForm";
import ReviewList from "@/components/ReviewList";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { reviewSortSchema } from "@/lib/validation";
import DbSetupNotice from "@/components/DbSetupNotice";
import { stockLabel, stockState } from "@/lib/stock";
import { jsonLdScript, pageMetadata, productJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * Per-product SEO/share metadata from the live product row: the
 * shared link shows the product name, price, category and photo.
 * If the product (or database) is unavailable, fall back to the
 * store defaults from the root layout instead of erroring — the
 * page itself handles the not-found / setup states.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) return {};
  try {
    const product = await getProductById(productId);
    if (!product) return {};
    return pageMetadata({
      title: product.name,
      description: `${product.name} (${product.category}) — ${formatINR(
        product.priceInPaise
      )}. ${product.description}`,
      path: `/products/${product.id}`,
      image: product.imageUrl,
    });
  } catch {
    return {};
  }
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reviewSort?: string }>;
}) {
  const { id } = await params;
  const { reviewSort } = await searchParams;
  const sort = reviewSortSchema.safeParse(reviewSort).data ?? "helpful";
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();

  let product: Awaited<ReturnType<typeof getProductById>> = null;
  let reviews: Awaited<ReturnType<typeof getProductReviews>> = [];
  let related: Awaited<ReturnType<typeof getRelatedProducts>> = [];
  let viewer: Awaited<ReturnType<typeof getCurrentUser>> = null;
  try {
    product = await getProductById(productId);
    if (product) {
      viewer = await getCurrentUser().catch(() => null);
      const [productReviews, relatedProducts] = await Promise.all([
        getProductReviews(productId, sort, viewer?.id),
        getRelatedProducts(product),
      ]);
      reviews = productReviews;
      related = relatedProducts;
    }
  } catch (error) {
    return (
      <DbSetupNotice message={error instanceof Error ? error.message : undefined} />
    );
  }

  if (!product) notFound();

  return (
    <div className="space-y-12">
      {/* schema.org Product data for search engines, from the live row */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(productJsonLd(product)) }}
      />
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
                  <span className="text-lg text-slate-500 line-through">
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
          <p
            className={`mt-2 text-sm font-medium ${
              stockState(product.stock) === "out-of-stock"
                ? "text-red-600"
                : stockState(product.stock) === "low-stock"
                  ? "text-amber-700"
                  : "text-emerald-600"
            }`}
          >
            {stockLabel(product.stock)}
            {stockState(product.stock) === "out-of-stock" &&
              " — browse the related products below for alternatives."}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <AddToCartButton product={product} />
            <WishlistButton productId={product.id} showLabel />
            <CompareButton
              showLabel
              product={{
                id: product.id,
                name: product.name,
                imageUrl: product.imageUrl,
              }}
            />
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
          <ReviewList
            key={`${sort}-${reviews.length}`}
            productId={product.id}
            sort={sort}
            viewer={{
              signedIn: viewer !== null,
              canVote: viewer !== null && normalizeRole(viewer.role) === "buyer",
            }}
            reviews={reviews.map((review) => ({
              ...review,
              createdAt: new Date(review.createdAt).toISOString(),
            }))}
          />
        )}
        <ReviewForm productId={product.id} />
      </section>

      {related.length > 0 && (
        <section>
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-900">Related products</h2>
            <Link
              href={`/products?category=${encodeURIComponent(product.category)}`}
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              View all in {product.category} →
            </Link>
          </div>
          <div className={PRODUCT_GRID_CLASS}>
            {related.map(({ product: relatedProduct, reasons }) => (
              <div key={relatedProduct.id} className="flex flex-col gap-2">
                <ProductCard product={relatedProduct} />
                {reasons.length > 0 && (
                  <p className="px-1 text-xs font-medium text-slate-500">
                    {reasons.join(" · ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed excludeId={product.id} />
    </div>
  );
}
