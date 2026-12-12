/**
 * Role system: every account is exactly one of buyer, seller or admin.
 *
 * The database enum keeps its original "user" value for buyers (renaming a
 * Postgres enum value would be a destructive migration for existing rows);
 * "seller" was added alongside it. Everything outside the database layer
 * uses the buyer/seller/admin names via normalizeRole()/toDbRole().
 */
export const ROLES = ["buyer", "seller", "admin"] as const;
export type Role = (typeof ROLES)[number];

/** Values stored in the `role` Postgres enum. */
export type DbRole = "user" | "seller" | "admin";

/** Roles a visitor may choose at sign-up. Admin is never self-service. */
export const SIGNUP_ROLES = ["buyer", "seller"] as const;
export type SignupRole = (typeof SIGNUP_ROLES)[number];

export function normalizeRole(value: unknown): Role {
  return value === "admin" || value === "seller" ? value : "buyer";
}

export function toDbRole(role: Role): DbRole {
  return role === "buyer" ? "user" : role;
}

export const ROLE_LABELS: Record<Role, string> = {
  buyer: "Buyer",
  seller: "Seller",
  admin: "Admin",
};

export const ROLE_DESCRIPTIONS: Record<SignupRole, string> = {
  buyer: "Shop products, keep a wishlist and track your orders.",
  seller: "Sell your own products and track your sales orders.",
};

/** Each role's own panel — the landing page after sign-in. */
export const PANEL_PATHS: Record<Role, string> = {
  buyer: "/buyer",
  seller: "/seller",
  admin: "/admin",
};

export function panelPathForRole(role: Role): string {
  return PANEL_PATHS[role];
}

/** Which role a protected path belongs to, or null if any signed-in role may use it. */
export function requiredRoleForPath(pathname: string): Role | null {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/seller")) return "seller";
  if (
    pathname.startsWith("/buyer") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/wishlist")
  ) {
    return "buyer";
  }
  return null;
}
