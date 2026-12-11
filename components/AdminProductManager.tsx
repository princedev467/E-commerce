"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/db/schema";
import { formatINR } from "@/lib/format";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "Electronics",
  imageUrl: "",
  galleryImageUrls: "",
  stock: "10",
  featured: false,
};

type FormState = typeof emptyForm;

export default function AdminProductManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.priceInPaise / 100),
      category: product.category,
      imageUrl: product.imageUrl,
      galleryImageUrls: (product.galleryImageUrls ?? []).join("\n"),
      stock: String(product.stock),
      featured: product.featured,
    });
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const data = new FormData();
    data.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: data });
    if (res.status === 503) {
      setNotice(
        "Cloudinary is not configured on this server, so uploads are disabled. Paste an image URL in the Image URL field instead."
      );
      return;
    }
    if (!res.ok) {
      setError("Image upload failed. You can paste an image URL instead.");
      return;
    }
    const result = await res.json();
    set("imageUrl", result.url);
    setNotice("Image uploaded to Cloudinary.");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    const payload = {
      ...(editingId ? { id: editingId } : {}),
      name: form.name,
      description: form.description,
      price: Number(form.price),
      category: form.category,
      imageUrl: form.imageUrl,
      galleryImageUrls: form.galleryImageUrls
        .split("\n")
        .map((url) => url.trim())
        .filter(Boolean),
      stock: Number(form.stock),
      featured: form.featured,
    };
    const res = await fetch("/api/admin/products", {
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
    const res = await fetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete the product.");
      return;
    }
    router.refresh();
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">
          {editingId ? `Edit product #${editingId}` : "Add a new product"}
        </h2>
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {notice && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input value={form.name} onChange={(e) => set("name", e.target.value)} required placeholder="Product name" className={inputClass} />
          <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputClass}>
            {["Electronics", "Fashion", "Home & Kitchen", "Fitness", "Books"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input value={form.price} onChange={(e) => set("price", e.target.value)} required type="number" min="1" step="0.01" placeholder="Price in ₹" className={inputClass} />
          <input value={form.stock} onChange={(e) => set("stock", e.target.value)} required type="number" min="0" placeholder="Stock" className={inputClass} />
          <input value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} required type="url" placeholder="Image URL" className={`${inputClass} sm:col-span-2`} />
          <textarea value={form.galleryImageUrls} onChange={(e) => set("galleryImageUrls", e.target.value)} rows={3} placeholder="Gallery image URLs (optional, one per line, up to 8) — extra views shown on the product page" className={`${inputClass} sm:col-span-2`} />
          <div className="sm:col-span-2">
            <label className="text-sm text-slate-600">
              Or upload an image (Cloudinary):{" "}
              <input type="file" accept="image/*" onChange={handleUpload} className="text-sm" />
            </label>
          </div>
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} required rows={3} placeholder="Product description" className={`${inputClass} sm:col-span-2`} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
            Featured product
          </label>
        </div>
        <div className="mt-4 flex gap-3">
          <button type="submit" disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300">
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
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3 font-medium text-slate-800">{product.name}</td>
                <td className="px-4 py-3 text-slate-500">{product.category}</td>
                <td className="px-4 py-3">{formatINR(product.priceInPaise)}</td>
                <td className="px-4 py-3">{product.stock}</td>
                <td className="px-4 py-3">
                  <button onClick={() => startEdit(product)} className="mr-3 font-medium text-indigo-600 hover:underline">Edit</button>
                  <button onClick={() => handleDelete(product.id, product.name)} className="font-medium text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">No products yet. Run the seed script or create one above.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
