import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { getProductsByIds, type ProductWithRating } from "@/lib/data";
import { MAX_COMPARE, parseCompareIds } from "@/lib/compare";
import { discountPercent, formatINR } from "@/lib/format";
import { stockLabel, stockState } from "@/lib/stock";
import AddToCartButton from "@/components/AddToCartButton";
import ColourSwatches from "@/components/ColourSwatches";
import DbSetupNotice from "@/components/DbSetupNotice";
import { Stars } from "@/components/ProductCard";
import {
  CompareClearButton,
  CompareFromStorage,
  CompareRemoveButton,
  CompareSync,
} from "@/components/ComparePageActions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Compare products",
  description:
    "Compare products side by side — price, rating, stock and colours.",
};

/**
 * Side-by-side product comparison. The products come from the
 * ?ids=1,2,3 URL (shareable) and are always re-read from the
 * database, so price, rating and stock are live. With no ids, the
 * device compare list takes over (see CompareFromStorage).
 */
export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids: idsParam } = await searchParams;
  const ids = parseCompareIds(idsParam);

  let products: ProductWithRating[] = [];
  if (ids.length > 0) {
    try {
      products = await getProductsByIds(ids);
    } catch (error) {
      return (
        <DbSetupNotice
          message={error instanceof Error ? error.message : undefined}
        />
      );
    }
  }

  const categories = new Set(products.map((p) => p.category));
  const lowestPrice =
    products.length > 1
      ? Math.min(...products.map((p) => p.priceInPaise))
      : null;
  const rated = products.filter((p) => p.reviewCount > 0);
  const highestRating =
    rated.length > 1 ? Math.max(...rated.map((p) => p.averageRating)) : null;

  const rows: {
    label: string;
    cell: (product: ProductWithRating) => ReactNode;
    highlight?: (product: ProductWithRating) => boolean;
  }[] = [
    {
      label: "Price",
      highlight: (p) => lowestPrice !== null && p.priceInPaise === lowestPrice,
      cell: (p) => {
        const discount = discountPercent(p.priceInPaise, p.compareAtPriceInPaise);
        return (
          <span>
            <span className="text-lg font-bold text-slate-900">
              {formatINR(p.priceInPaise)}
            </span>
            {discount !== null && p.compareAtPriceInPaise && (
              <span className="mt-0.5 block text-xs text-slate-500">
                <span className="line-through">
                  {formatINR(p.compareAtPriceInPaise)}
                </span>{" "}
                <span className="font-semibold text-emerald-600">
                  {discount}% off
                </span>
              </span>
            )}
            {lowestPrice !== null && p.priceInPaise === lowestPrice && (
              <span className="mt-1 inline-block rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                Lowest price
              </span>
            )}
          </span>
        );
      },
    },
    {
      label: "Rating",
      highlight: (p) =>
        highestRating !== null &&
        p.reviewCount > 0 &&
        p.averageRating === highestRating,
      cell: (p) =>
        p.reviewCount > 0 ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <Stars rating={p.averageRating} />
            <span className="text-slate-600">
              {p.averageRating.toFixed(1)} ({p.reviewCount} review
              {p.reviewCount === 1 ? "" : "s"})
            </span>
          </span>
        ) : (
          <span className="text-slate-400">No reviews yet</span>
        ),
    },
    { label: "Category", cell: (p) => p.category },
    {
      label: "Availability",
      cell: (p) =>
        <span
          className={`font-medium ${
            stockState(p.stock) === "out-of-stock"
              ? "text-red-600"
              : stockState(p.stock) === "low-stock"
                ? "text-amber-600"
                : "text-emerald-600"
          }`}
        >
          {stockLabel(p.stock)}
        </span>,
    },
    {
      label: "Colours",
      cell: (p) => {
        const variants = p.colourVariants ?? [];
        if (variants.length === 0) return <span className="text-slate-400">—</span>;
        return (
          <span className="flex flex-wrap items-center gap-2">
            <ColourSwatches variants={variants} selectedName={null} />
            <span className="text-slate-600">
              {variants.map((v) => v.name).join(", ")}
            </span>
          </span>
        );
      },
    },
    {
      label: "Featured",
      cell: (p) =>
        p.featured ? (
          <span className="font-medium text-indigo-600">Yes</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      label: "Description",
      cell: (p) => <span className="text-slate-600">{p.description}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Compare products
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {products.length > 0
              ? `Comparing ${products.length} of up to ${MAX_COMPARE} products, with live prices and stock.`
              : `Pick up to ${MAX_COMPARE} products and see them side by side.`}
          </p>
        </div>
        {products.length > 0 && <CompareClearButton />}
      </div>

      {ids.length === 0 ? (
        <CompareFromStorage />
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            These products are no longer available
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            They may have been removed from the store.
          </p>
          <Link
            href="/products"
            className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <>
          <CompareSync
            items={products.map((p) => ({
              id: p.id,
              name: p.name,
              imageUrl: p.imageUrl,
            }))}
          />
          {products.length === 1 && (
            <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
              Add at least one more product to compare it with this one —{" "}
              <Link href="/products" className="font-semibold underline">
                browse products
              </Link>{" "}
              and tap the compare icon.
            </p>
          )}
          {categories.size > 1 && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              You are comparing products from different categories (
              {[...categories].join(", ")}).
            </p>
          )}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th scope="col" className="w-32 p-4 text-left align-bottom">
                    <span className="sr-only">Product</span>
                  </th>
                  {products.map((product) => (
                    <th
                      key={product.id}
                      scope="col"
                      className="min-w-44 p-4 text-left align-top"
                    >
                      <Link
                        href={`/products/${product.id}`}
                        className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          sizes="(max-width: 768px) 50vw, 25vw"
                          className="object-cover"
                        />
                      </Link>
                      <Link
                        href={`/products/${product.id}`}
                        className="mt-3 block font-semibold leading-snug text-slate-900 hover:text-indigo-700"
                      >
                        {product.name}
                      </Link>
                      <span className="mt-1 block">
                        <CompareRemoveButton
                          productId={product.id}
                          productName={product.name}
                          remainingIds={products
                            .filter((p) => p.id !== product.id)
                            .map((p) => p.id)}
                        />
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <th
                      scope="row"
                      className="p-4 text-left align-top font-semibold text-slate-500"
                    >
                      {row.label}
                    </th>
                    {products.map((product) => (
                      <td
                        key={product.id}
                        className={`p-4 align-top ${
                          row.highlight?.(product) ? "bg-emerald-50/70" : ""
                        }`}
                      >
                        {row.cell(product)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th
                    scope="row"
                    className="p-4 text-left align-top font-semibold text-slate-500"
                  >
                    Buy
                  </th>
                  {products.map((product) => (
                    <td key={product.id} className="p-4 align-top">
                      <span className="flex flex-wrap items-center gap-2">
                        <AddToCartButton product={product} compact />
                        <Link
                          href={`/products/${product.id}`}
                          className="text-sm font-medium text-indigo-600 hover:underline"
                        >
                          View product
                        </Link>
                      </span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
