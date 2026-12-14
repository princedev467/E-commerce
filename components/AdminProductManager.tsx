"use client";

import type { Product } from "@/db/schema";
import ProductManager from "./ProductManager";

/**
 * Admin flavour of the shared ProductManager: every product, the admin
 * API, and the featured toggle only the admin may set.
 */
export default function AdminProductManager({
  products,
  categories,
}: {
  products: Product[];
  categories: string[];
}) {
  return (
    <ProductManager
      products={products}
      categories={categories}
      apiPath="/api/admin/products"
      allowFeatured
      emptyMessage="No products yet. Run the seed script or create one above."
    />
  );
}
