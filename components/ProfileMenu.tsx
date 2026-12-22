"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import { normalizeRole, panelPathForRole, ROLE_LABELS } from "@/lib/roles";
import {
  BoxIcon,
  ChevronDownIcon,
  GridIcon,
  HeartIcon,
  LocationIcon,
  LogoutIcon,
  SettingsIcon,
  SignInIcon,
  UserIcon,
} from "./icons";

export interface HeaderUser {
  name: string;
  email: string;
  role: string;
}

interface MenuItem {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const itemClass =
  "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 focus:bg-indigo-50 focus:outline-none";

/**
 * Profile icon + dropdown. Signed in: account, orders/wishlist (buyers),
 * the user's role panel, account settings and logout. Signed out:
 * sign in / sign up. Closes on outside click and Escape; the button
 * exposes aria-haspopup/aria-expanded for keyboard and screen-reader users.
 */
export default function ProfileMenu({ user }: { user: HeaderUser | null }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function signOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    window.location.href = "/";
  }

  const role = user ? normalizeRole(user.role) : null;
  const items: MenuItem[] = user
    ? [
        { href: "/account", label: "My Profile", Icon: UserIcon },
        ...(role === "buyer"
          ? [
              { href: "/orders", label: "My Orders", Icon: BoxIcon },
              { href: "/wishlist", label: "Wishlist", Icon: HeartIcon },
              {
                href: "/account/addresses",
                label: "Saved Addresses",
                Icon: LocationIcon,
              },
            ]
          : []),
        {
          href: panelPathForRole(role!),
          label: `${ROLE_LABELS[role!]} Panel`,
          Icon: GridIcon,
        },
        { href: "/account#settings", label: "Settings", Icon: SettingsIcon },
      ]
    : [
        { href: "/signin", label: "Sign in", Icon: SignInIcon },
        { href: "/signup", label: "Sign up", Icon: UserIcon },
      ];

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={user ? `Account menu for ${user.name}` : "Account menu"}
        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
      >
        <UserIcon className="h-6 w-6" />
        <span className="hidden max-w-24 truncate text-sm font-medium xl:block">
          {user ? user.name.split(" ")[0] : "Account"}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
        >
          {user && (
            <div className="border-b border-slate-100 px-4 py-2.5">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">
                {user.email} · {ROLE_LABELS[role!]}
              </p>
            </div>
          )}
          {items.map(({ href, label, Icon }) => (
            <Link
              key={`${href}-${label}`}
              href={href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <Icon className="h-5 w-5 shrink-0 text-slate-400" />
              {label}
            </Link>
          ))}
          {user && (
            <button
              type="button"
              role="menuitem"
              onClick={signOut}
              className={`${itemClass} border-t border-slate-100 text-red-600 hover:bg-red-50 hover:text-red-700 focus:bg-red-50`}
            >
              <LogoutIcon className="h-5 w-5 shrink-0" />
              Logout
            </button>
          )}
        </div>
      )}
    </div>
  );
}
