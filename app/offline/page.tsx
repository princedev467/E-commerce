import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { STORE } from "@/lib/store";

/**
 * Offline fallback, precached by the service worker (public/sw.js) and
 * shown when a shopper opens the installed app with no connection.
 * Deliberately static — it must render with no network and no database.
 */
export const metadata: Metadata = {
  title: "You are offline",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <LogoMark className="h-16 w-16" />
      <h1 className="mt-6 text-2xl font-bold text-slate-900">
        You are offline
      </h1>
      <p className="mt-2 text-slate-500">
        {STORE.name} needs an internet connection to load products, prices
        and your orders. Check your connection and try again — anything
        already in your cart stays saved on this device.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500"
        >
          Try again
        </Link>
        <Link
          href="/products"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
        >
          All Products
        </Link>
      </div>
    </div>
  );
}
