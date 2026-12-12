import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { normalizeRole, panelPathForRole, requiredRoleForPath } from "@/lib/roles";

const PROTECTED_PREFIXES = [
  "/checkout",
  "/orders",
  "/account",
  "/admin",
  "/seller",
  "/buyer",
  "/wishlist",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const token = request.cookies.get("session")?.value;
  const secret = process.env.JWT_SECRET
    ? new TextEncoder().encode(process.env.JWT_SECRET)
    : null;

  let role: ReturnType<typeof normalizeRole> | null = null;
  if (token && secret) {
    try {
      const { payload } = await jwtVerify(token, secret);
      // Legacy sessions carry role "user", which normalises to buyer.
      role = normalizeRole(payload.role);
    } catch {
      role = null;
    }
  }

  if (!role) {
    const url = request.nextUrl.clone();
    url.pathname = "/signin";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Each panel (and the buyer-only shopping pages) belongs to one role;
  // anyone else lands on their own panel instead of a dead end.
  const required = requiredRoleForPath(pathname);
  if (required && role !== required) {
    const url = request.nextUrl.clone();
    url.pathname = panelPathForRole(role);
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/checkout/:path*",
    "/orders/:path*",
    "/account/:path*",
    "/admin/:path*",
    "/seller/:path*",
    "/buyer/:path*",
    "/wishlist/:path*",
  ],
};
