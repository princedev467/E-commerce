"use client";

import { LOW_STOCK_THRESHOLD } from "@/lib/stock";
import { useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/db/schema";
import { formatINR } from "@/lib/format";
import ColourSwatches from "./ColourSwatches";

/**
 * Shared product manager for the seller and admin panels: one form and
 * table, pointed at the panel's own API (`apiPath`). A product has a main
 * image plus up to 8 showcase/gallery images, and up to 12 colour
 * variants, each with a swatch colour and an optional image of its own.
 * Categories come from the database (the field also accepts a new one).
 * Only the admin sees the featured toggle.
 */

const MAX_IMAGES = 9; // 1 main + 8 gallery, matching the API validation
const MAX_COLOURS = 12;

interface VariantForm {
  name: string;
  hex: string;
  imageUrl: string;
}

interface FormState {
  name: string;
  description: string;
  price: string;
  compareAtPrice: string;
  category: string;
  images: string[];
  variants: VariantForm[];
  stock: string;
  featured: boolean;
}

function emptyForm(categories: string[]): FormState {
  return {
    name: "",
    description: "",
    price: "",
    compareAtPrice: "",
    category: categories[0] ?? "",
    images: [""],
    variants: [],
    stock: "10",
    featured: false,
  };
}

export default function ProductManager({
  products,
  categories,
  apiPath,
  allowFeatured = false,
  emptyMessage = "No products yet. Add your first product above.",
}: {
  products: Product[];
  categories: string[];
  apiPath: string;
  allowFeatured?: boolean;
  emptyMessage?: string;
}) {
  const router = useRouter();
  const categoryListId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm(categories));
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.priceInPaise / 100),
      compareAtPrice:
        product.compareAtPriceInPaise != null
          ? String(product.compareAtPriceInPaise / 100)
          : "",
      category: product.category,
      images: [product.imageUrl, ...(product.galleryImageUrls ?? [])],
      variants: (product.colourVariants ?? []).map((v) => ({
        name: v.name,
        hex: v.hex,
        imageUrl: v.imageUrl ?? "",
      })),
      stock: String(product.stock),
      featured: product.featured,
    });
    setError(null);
    setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm(categories));
  }

  /** Upload one file via /api/upload; returns its URL or null (with a message set). */
  async function uploadFile(file: File): Promise<string | null> {
    const data = new FormData();
    data.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: data });
    if (res.status === 503) {
      setNotice(
        "Cloudinary is not configured on this server, so uploads are disabled. Paste image URLs instead."
      );
      return null;
    }
    if (!res.ok) {
      setError("Image upload failed. You can paste an image URL instead.");
      return null;
    }
    const result = await res.json();
    return typeof result.url === "string" ? result.url : null;
  }

  /** Append uploaded files to the image list (first image stays the main one). */
  async function handleImageUploads(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setError(null);
    setUploading(true);
    const urls: string[] = [];
    for (const file of files) {
      const url = await uploadFile(file);
      if (url) urls.push(url);
    }
    setUploading(false);
    if (urls.length === 0) return;
    setForm((prev) => {
      const existing = prev.images.filter((u) => u.trim());
      return { ...prev, images: [...existing, ...urls].slice(0, MAX_IMAGES) };
    });
    setNotice(`${urls.length} image(s) uploaded.`);
  }

  async function handleVariantImageUpload(
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setUploading(true);
    const url = await uploadFile(file);
    setUploading(false);
    if (url) updateVariant(index, { imageUrl: url });
  }

  function updateImage(index: number, value: string) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((u, i) => (i === index ? value : u)),
    }));
  }

  function removeImage(index: number) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  }

  function updateVariant(index: number, patch: Partial<VariantForm>) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) =>
        i === index ? { ...v, ...patch } : v
      ),
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const images = form.images.map((u) => u.trim()).filter(Boolean);
    if (images.length === 0) {
      setError("Add at least one product image (upload or paste a URL).");
      return;
    }
    if (
      form.compareAtPrice.trim() &&
      Number(form.compareAtPrice) <= Number(form.price)
    ) {
      setError("Compare-at price must be higher than the selling price.");
      return;
    }
    setBusy(true);
    const payload = {
      ...(editingId ? { id: editingId } : {}),
      name: form.name,
      description: form.description,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice.trim()
        ? Number(form.compareAtPrice)
        : null,
      category: form.category,
      imageUrl: images[0],
      galleryImageUrls: images.slice(1),
      colourVariants: form.variants
        .filter((v) => v.name.trim())
        .map((v) => ({
          name: v.name.trim(),
          hex: v.hex,
          ...(v.imageUrl.trim() ? { imageUrl: v.imageUrl.trim() } : {}),
        })),
      stock: Number(form.stock),
      featured: form.featured,
    };
    const res = await fetch(apiPath, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not save the product.");
      return;
    }
    setNotice(editingId ? "Product updated." : "Product created.");
    cancelEdit();
    router.refresh();
  }

  async function handleDelete(id: number, name: string) {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setError(null);
    const res = await fetch(`${apiPath}?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not delete the product.");
      return;
    }
    if (editingId === id) cancelEdit();
    setNotice("Product deleted.");
    router.refresh();
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";
  const labelClass = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

  return (
    <div className="space-y-8">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-lg font-bold text-slate-900">
          {editingId ? `Edit product #${editingId}` : "Add a new product"}
        </h2>
        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}
        {notice && (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="pm-name">Title</label>
            <input id="pm-name" value={form.name} onChange={(e) => set("name", e.target.value)} required placeholder="Product name" className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="pm-category">Category</label>
            <input
              id="pm-category"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              required
              list={categoryListId}
              placeholder="Pick a category or type a new one"
              className={inputClass}
            />
            <datalist id={categoryListId}>
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className={labelClass} htmlFor="pm-price">Price (₹)</label>
            <input id="pm-price" value={form.price} onChange={(e) => set("price", e.target.value)} required type="number" min="1" step="0.01" placeholder="Price in ₹" className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="pm-compare-at">Compare-at / MRP price (₹, optional)</label>
            <input id="pm-compare-at" value={form.compareAtPrice} onChange={(e) => set("compareAtPrice", e.target.value)} type="number" min="1" step="0.01" placeholder="Higher than price = % off badge" className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="pm-stock">Stock</label>
            <input id="pm-stock" value={form.stock} onChange={(e) => set("stock", e.target.value)} required type="number" min="0" placeholder="Stock" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor="pm-description">Description</label>
            <textarea id="pm-description" value={form.description} onChange={(e) => set("description", e.target.value)} required rows={3} placeholder="Product description" className={inputClass} />
          </div>
        </div>

        <fieldset className="mt-5">
          <legend className={labelClass}>
            Product images — first is the main image, the rest form the showcase gallery
          </legend>
          <div className="space-y-2">
            {form.images.map((url, i) => (
              <div key={i} className="flex items-center gap-3">
                {url.trim() ? (
                  // Plain img: seller-pasted URLs can be any host.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover" />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 text-[10px] font-medium text-slate-400">
                    {i === 0 ? "Main" : `View ${i + 1}`}
                  </span>
                )}
                <input
                  value={url}
                  onChange={(e) => updateImage(i, e.target.value)}
                  type="url"
                  required={i === 0}
                  placeholder={i === 0 ? "Main image URL" : `Gallery image ${i + 1} URL`}
                  aria-label={i === 0 ? "Main image URL" : `Gallery image ${i + 1} URL`}
                  className={inputClass}
                />
                {form.images.length > 1 && (
                  <button type="button" onClick={() => removeImage(i)} className="shrink-0 text-sm font-medium text-red-600 hover:underline">
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {form.images.length < MAX_IMAGES && (
              <button
                type="button"
                onClick={() => set("images", [...form.images, ""])}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                + Add image URL
              </button>
            )}
            <label className="text-sm text-slate-600">
              Or upload images (Cloudinary, multiple allowed):{" "}
              <input type="file" accept="image/*" multiple onChange={handleImageUploads} disabled={uploading} className="text-sm" />
            </label>
            {uploading && <span className="text-sm text-slate-500">Uploading…</span>}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className={labelClass}>
            Colour variants (optional) — each colour can have its own image
          </legend>
          <div className="space-y-2">
            {form.variants.map((variant, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input
                  type="color"
                  value={variant.hex}
                  onChange={(e) => updateVariant(i, { hex: e.target.value })}
                  aria-label={`Colour ${i + 1} swatch`}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
                <input
                  value={variant.name}
                  onChange={(e) => updateVariant(i, { name: e.target.value })}
                  placeholder="Colour name, e.g. Midnight Black"
                  aria-label={`Colour ${i + 1} name`}
                  className={`${inputClass} sm:w-48`}
                />
                <input
                  value={variant.imageUrl}
                  onChange={(e) => updateVariant(i, { imageUrl: e.target.value })}
                  type="url"
                  placeholder="Image URL for this colour (optional)"
                  aria-label={`Colour ${i + 1} image URL`}
                  className={`${inputClass} min-w-52 flex-1`}
                />
                <label className="shrink-0 text-sm font-medium text-indigo-600 hover:underline">
                  Upload
                  <input type="file" accept="image/*" onChange={(e) => handleVariantImageUpload(i, e)} disabled={uploading} className="sr-only" />
                </label>
                <button
                  type="button"
                  onClick={() => set("variants", form.variants.filter((_, j) => j !== i))}
                  className="shrink-0 text-sm font-medium text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          {form.variants.length < MAX_COLOURS && (
            <button
              type="button"
              onClick={() =>
                set("variants", [...form.variants, { name: "", hex: "#1f2937", imageUrl: "" }])
              }
              className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              + Add colour variant
            </button>
          )}
        </fieldset>

        {allowFeatured && (
          <label className="mt-5 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
            Featured product
          </label>
        )}

        <div className="mt-5 flex gap-3">
          <button type="submit" disabled={busy || uploading} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300">
            {busy ? "Saving..." : editingId ? "Save changes" : "Create product"}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Colours</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">
                  <span className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={product.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover" />
                    <Link href={`/products/${product.id}`} className="font-medium text-slate-800 hover:text-indigo-700">
                      {product.name}
                    </Link>
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{product.category}</td>
                <td className="px-4 py-3 font-medium">
                  {formatINR(product.priceInPaise)}
                  {product.compareAtPriceInPaise != null &&
                    product.compareAtPriceInPaise > product.priceInPaise && (
                      <span className="ml-1.5 text-xs font-normal text-slate-400 line-through">
                        {formatINR(product.compareAtPriceInPaise)}
                      </span>
                    )}
                </td>
                <td className={`px-4 py-3 font-medium ${product.stock <= LOW_STOCK_THRESHOLD ? "text-red-600" : "text-slate-700"}`}>
                  {product.stock}
                </td>
                <td className="px-4 py-3">
                  <ColourSwatches variants={product.colourVariants ?? []} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <button onClick={() => startEdit(product)} className="mr-3 font-medium text-indigo-600 hover:underline">Edit</button>
                  <button onClick={() => handleDelete(product.id, product.name)} className="font-medium text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">{emptyMessage}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
