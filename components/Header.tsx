"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./CartContext";
import SearchAutocomplete from "./SearchAutocomplete";
import { normalizeRole, panelPathForRole, ROLE_LABELS } from "@/lib/roles";

interface MeResponse {
  user: { name: string; email: string; role: string } | null;
}

export default function Header() {
  const { count } = useCart();
  const [user, setUser] = useState<MeResponse["user"]>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data: MeResponse) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  async function signOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="text-xl font-bold tracking-tight text-slate-900">
          Shop<span className="text-indigo-600">Sphere</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 md:flex">
          <Link href="/products" className="hover:text-indigo-600">Products</Link>
          <Link href="/products?category=Electronics" className="hover:text-indigo-600">Electronics</Link>
          <Link href="/products?category=Fashion" className="hover:text-indigo-600">Fashion</Link>
          {user && (
            <Link href={panelPathForRole(normalizeRole(user.role))} className="hover:text-indigo-600">
              {ROLE_LABELS[normalizeRole(user.role)]} panel
            </Link>
          )}
        </nav>
        <SearchAutocomplete className="mx-auto hidden w-full max-w-md flex-1 lg:block" />
        <div className="ml-auto flex items-center gap-4 text-sm font-medium">
          <Link href="/cart" className="relative text-slate-700 hover:text-indigo-600">
            Cart
            {count > 0 && (
              <span className="absolute -right-3 -top-2 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          {user ? (
            <>
              {normalizeRole(user.role) === "buyer" && (
                <>
                  <Link href="/wishlist" className="hidden text-slate-700 hover:text-indigo-600 sm:block">
                    Wishlist
                  </Link>
                  <Link href="/orders" className="hidden text-slate-700 hover:text-indigo-600 sm:block">
                    Orders
                  </Link>
                </>
              )}
              <Link href="/account" className="hidden text-slate-700 hover:text-indigo-600 sm:block">
                {user.name.split(" ")[0]}
              </Link>
              <button onClick={signOut} className="text-slate-500 hover:text-red-600">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/signin" className="text-slate-700 hover:text-indigo-600">Sign in</Link>
              <Link
                href="/signup"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-700"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
