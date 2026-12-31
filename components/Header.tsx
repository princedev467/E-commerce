"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useCart } from "./CartContext";
import Logo from "./Logo";
import ProfileMenu, { type HeaderUser } from "./ProfileMenu";
import SearchAutocomplete from "./SearchAutocomplete";
import { CartIcon, HeartIcon } from "./icons";
import { normalizeRole } from "@/lib/roles";
import { STORE, WISHLIST_CHANGED_EVENT } from "@/lib/store";

function HeaderIconLink({
  href,
  label,
  badge,
  children,
}: {
  href: string;
  label: string;
  badge?: number;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={badge ? `${label}, ${badge} items` : label}
      className="relative flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 hover:text-indigo-600"
    >
      <span className="relative">
        {children}
        {badge !== undefined && badge > 0 && (
          <span aria-hidden="true" className="absolute -right-2.5 -top-2 min-w-5 rounded-full bg-indigo-600 px-1 py-0.5 text-center text-[10px] font-bold leading-none text-white">
            {badge}
          </span>
        )}
      </span>
      <span className="hidden text-sm font-medium xl:block">{label}</span>
    </Link>
  );
}

/**
 * Two-row sticky header:
 *  1. logo + store name, search (with icon + autocomplete), cart and
 *     wishlist icons with live count badges, profile dropdown.
 *     No Orders item here — orders live in the profile dropdown.
 *  2. divider, then the menu row: Home, All Products and the categories
 *     loaded dynamically from the database (/api/categories).
 * On mobile the search moves to its own full-width row under row 1.
 */
export default function Header() {
  const { count: cartCount } = useCart();
  const pathname = usePathname();
  const [user, setUser] = useState<HeaderUser | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data: { user: HeaderUser | null }) => setUser(data.user))
      .catch(() => setUser(null));
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((data: { categories: string[] }) => setCategories(data.categories))
      .catch(() => setCategories([]));
  }, []);

  const isBuyer = user !== null && normalizeRole(user.role) === "buyer";

  useEffect(() => {
    if (!isBuyer) {
      setWishlistCount(0);
      return;
    }
    let cancelled = false;
    fetch("/api/wishlist")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items: unknown[] }) => {
        if (!cancelled) setWishlistCount(data.items.length);
      })
      .catch(() => {});
    function onWishlistChanged(event: Event) {
      const delta = (event as CustomEvent<number>).detail ?? 0;
      setWishlistCount((prev) => Math.max(0, prev + delta));
    }
    window.addEventListener(WISHLIST_CHANGED_EVENT, onWishlistChanged);
    return () => {
      cancelled = true;
      window.removeEventListener(WISHLIST_CHANGED_EVENT, onWishlistChanged);
    };
  }, [isBuyer]);

  const menuLinkClass = (active: boolean) =>
    `whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium ${
      active
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-[0_1px_0_rgba(15,23,42,0.04)] backdrop-blur">
      {/* Row 1: logo, search, cart / wishlist / profile */}
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
        <Link href="/" aria-label={`${STORE.name} home`} className="shrink-0">
          <Logo />
        </Link>
        <SearchAutocomplete className="mx-auto hidden w-full max-w-xl flex-1 md:block" />
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <HeaderIconLink href="/wishlist" label="Wishlist" badge={wishlistCount}>
            <HeartIcon className="h-6 w-6" />
          </HeaderIconLink>
          <HeaderIconLink href="/cart" label="Cart" badge={cartCount}>
            <CartIcon className="h-6 w-6" />
          </HeaderIconLink>
          <ProfileMenu user={user} />
        </div>
      </div>

      {/* Mobile search row */}
      <div className="mx-auto max-w-7xl px-4 pb-3 md:hidden">
        <SearchAutocomplete className="w-full" />
      </div>

      {/* Row 2: menu — Home, All Products, dynamic categories */}
      <div className="border-t border-slate-200">
        <nav
          aria-label="Store menu"
          className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={menuLinkClass(pathname === "/")}>
            Home
          </Link>
          <Link href="/products" aria-current={pathname === "/products" ? "page" : undefined} className={menuLinkClass(pathname === "/products")}>
            All Products
          </Link>
          {categories.map((category) => (
            <Link
              key={category}
              href={`/products?category=${encodeURIComponent(category)}`}
              className={menuLinkClass(false)}
            >
              {category}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
