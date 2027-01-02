# 🛒 E-Commerce Application

<p align="center">
  A complete, full-stack e-commerce platform built with <strong>Next.js, TypeScript, Drizzle ORM, PostgreSQL, and Cloudinary</strong>.
</p>

<p align="center">
  ✅ <strong>Status: Completed</strong> — all features listed below are implemented in this repository.
</p>

---

## 📌 Project Overview

ShopSphere is a full-stack e-commerce web application with a product catalogue, search and filtering, a persistent shopping cart, JWT-based authentication, checkout with order management, product reviews and ratings, and an admin dashboard for managing products. Prices are in INR, the UI is fully responsive, and the backend is a PostgreSQL database accessed through Drizzle ORM with Zod-validated API routes.

---

## 🚀 Features & Status

| Feature | Status |
|---------|--------|
| Product listing with seed catalogue (14 products) | ✅ Completed |
| Product detail pages with ranked related products (see below) | ✅ Completed |
| Search, category & price filtering, and sorting | ✅ Completed |
| Search autocomplete / suggestions in the site header (live product suggestions with thumbnail, price, rating and matching categories, debounced, with keyboard navigation and a "see all results" link) | ✅ Completed |
| Shopping cart (add / remove / quantity, totals, persisted in localStorage) | ✅ Completed |
| User authentication (sign-up / sign-in, bcrypt-hashed passwords, JWT session cookie) | ✅ Completed |
| Role system with three panels — buyer (`/buyer`: orders, wishlist, spending), seller (`/seller`: add / edit / delete own products with multiple images and colour variants, stock, sales orders and revenue) and admin (`/admin`: store overview and product management); account type (buyer/seller) chosen at sign-up, admin is never self-service, role-based access control in middleware and API routes, products carry an owning seller | ✅ Completed |
| Protected routes (checkout, orders, wishlist, account and the buyer/seller/admin panels) via middleware, with wrong-role visits redirected to the visitor's own panel | ✅ Completed |
| Checkout flow with shipping details and payment method (card / UPI simulated payment, or cash on delivery) | ✅ Completed |
| Order management (order history, statuses, itemised totals, stock decrement) | ✅ Completed |
| Order tracking (`/orders/[id]`) — placed → payment confirmed → shipped → delivered timeline from the order's live database status (cancelled orders show a cancelled notice; no delivery dates are invented), delivery address, payment method/status with cash-on-delivery amount due, itemised totals with coupon saving; compact progress + Track order links in order history and the buyer panel, Track your order after checkout; only the customer who placed the order (or an admin) can view it, via the page and `GET /api/orders/[id]` | ✅ Completed |
| Downloadable invoice — one-click PDF invoice for any order from order history and the tracking page (`GET /api/orders/[id]/invoice`), generated server-side from the order's live database row with no extra dependency: ShopSphere branding, invoice number derived from the order, billed/delivered-to address, payment method/status with cash-on-delivery amount due, itemised lines, coupon saving and total (cancelled orders are marked cancelled); only the customer who placed the order (or an admin) can download it | ✅ Completed |
| Saved address book — buyers save up to 10 delivery addresses with labels (Home, Office, …) at `/account/addresses` (add / edit / delete, one default address, deleting the default promotes the next most recent); checkout pre-selects the default saved address, lets the buyer pick another saved address or type a new one, and can save a new checkout address for next time; past orders keep their own copy of the shipping details, and every address is private to its owner (`/api/addresses`) | ✅ Completed |
| User profile page (`/account`, every role) — initials avatar, role and member-since summary (buyers also see their order count), edit name and email (changing the email requires the current password and an address no other account uses; the session is re-issued with the new email), and change password (current password verified, new password confirmed and must differ); updates are scoped to the signed-in user (`PATCH /api/account/profile`, `PATCH /api/account/password`), header name refreshes after saving | ✅ Completed |
| Product reviews & ratings — buyers review products (average rating on cards and the product page), mark other buyers' reviews as helpful (one vote per buyer, click again to remove it, never on your own review), and sort reviews by most helpful / newest / oldest / highest / lowest rated; helpful counts and your vote state come from the database (`review_helpful_votes`, `POST /api/products/[id]/reviews/[reviewId]/helpful`) | ✅ Completed |
| Wishlist (save products for later, heart toggle on cards & product pages, dedicated wishlist page) | ✅ Completed |
| Coupon / discount codes at checkout (percent & flat codes, minimum order, discount cap, usage limit, expiry; validated server-side and recorded on the order) | ✅ Completed |
| Gift wrapping & gift message at checkout — optional gift wrap for the whole order at one flat fee (₹99, priced server-side from `lib/gift.ts`, added after any coupon discount which applies to the items subtotal only) plus a free gift message card (up to 200 characters); the fee charged and message are stored on the order and shown in order history, on the tracking page, on the PDF invoice and in the admin orders list so fulfilment can see them | ✅ Completed |
| Product image gallery (main image with hover zoom, thumbnails, previous/next arrows, keyboard navigation and image counter on the product page; extra views editable in admin, seed products get detail-crop views) | ✅ Completed |
| Recently viewed products (last 8 products you opened, shown on the home page and product pages, works without signing in, with a clear-history option) | ✅ Completed |
| Product comparison — pick up to 4 products with the compare icon on any card or the Compare button on a product page (kept on the device, no sign-in needed); a floating tray shows your picks, and `/compare?ids=…` shows them side by side with live price (lowest highlighted), rating, category, stock, colours and description, plus add-to-cart per product; the comparison URL can be shared, and comparing across categories is flagged | ✅ Completed |
| Inventory / low-stock alerts for admin — the admin panel opens with an inventory report: every out-of-stock and low-stock product (shared threshold, low = 5 or fewer) most urgent first (out of stock, then low stock selling fast, then low stock), with owning seller, units sold in the last 30 days (cancelled orders excluded), estimated days of cover, stock value at selling prices and a suggested restock quantity; filter by needs-attention / out-of-stock / low-stock / all and search by product, category or seller; one-click restock adds units atomically (`PATCH /api/admin/inventory`, admin only) without a full product edit; summary banner totals units, inventory value and the value of restocking every suggestion | ✅ Completed |
| Low-stock & out-of-stock handling — one shared stock rule (`lib/stock.ts`: low stock = 5 or fewer) drives card badges, product-page/compare availability ("Only N left — order soon"), seller low-stock count and admin highlighting; add-to-cart and cart quantities are capped at available stock ("All N in cart" when the cart holds every unit); the cart and checkout re-check live stock (`GET /api/products/stock`) and warn with adjust/remove options before order placement if stock dropped or sold out, blocking checkout until fixed (order creation still re-checks server-side); an "In stock only" filter on All Products and Search hides sold-out products | ✅ Completed |
| Seller product management — sellers add products (title, description, price, category, stock) with multiple showcase images (upload or paste URLs, first image is the main one) and colour variants (swatch + optional image per colour; choosing a colour on the product page shows its image, swatches appear on product cards), and see / edit / delete only their own products and prices in the seller panel; products in past orders cannot be deleted (set stock to 0 instead) | ✅ Completed |
| Admin product management (create / edit / delete any product, incl. images and colour variants, admin role only; shares one product-manager form and CRUD implementation with the seller panel) | ✅ Completed |
| Admin management — revenue by seller (plus store products, excluding cancelled orders), users & sellers (search, approve a buyer as seller, disable a seller back to buyer, manage admin access; an admin cannot change their own role), order management (latest orders with buyer/items/total, status changes buyers see in their history) and coupon management (create percent/flat codes with minimum order, cap, usage limit and expiry, switch on/off, delete) | ✅ Completed |
| Dedicated search page (`/search`) — full results with the fixed product cards at 5 per row on desktop (responsive below), relevance ranking by default (name, then category, then description; rating breaks ties), shared horizontal filter bar with All Products (category / price / sort, no duplicated code), result categories with counts, recent searches kept on the device, helpful no-results state with database categories, and a search landing (browse categories + featured products) when no query is typed; header autocomplete "see all results" now opens this page | ✅ Completed |
| Catalogue pagination — All Products and Search results show 20 products per page (four rows at the widest grid) with a shared pagination bar ("Showing X–Y of Z", previous/next and page numbers with ellipses, keyboard/screen-reader friendly); the page lives in the URL (`?page=2`) alongside the active search/category/price/stock/sort filters, so pages are shareable, changing filters restarts at page 1, and a page past the end serves the last page instead of an empty grid; search result-category counts cover the full result set across every page; `GET /api/products?page=&pageSize=` returns one page plus pagination totals (omitting them keeps the original full-list response) | ✅ Completed |
| Related products — the product-page rail shows one full row (5 on wide screens) ranked by real signals, not just the newest in the category: same category, products bought in the same orders as this one (cancelled orders excluded), shared name/description keywords, price closeness, rating, featured and same-seller, with out-of-stock items demoted so in-stock alternatives come first; each card says why it is there ("Bought with this item", "More in Electronics", "Similar price", "Top rated"), featured products fill the rail when a category is small, and a "View all in <category>" link opens the filtered catalogue (`lib/related-products.ts`, bounded candidate queries — the whole catalogue is never loaded) | ✅ Completed |
| Product cards — proper SVG icons (wishlist heart, add-to-cart with added state, partial-fill rating stars), discount badge + struck-through compare-at (MRP) price when the seller/admin sets one (never invented), featured / low-stock / out-of-stock badges, colour swatches on the card that swap the card image to the chosen colour, equal-height titles, hover/focus states, all data dynamic from the database | ✅ Completed |
| Image uploads via Cloudinary, with manual-URL fallback when not configured | ✅ Completed |
| Header, logo, loader & profile UI — ShopSphere logo (header, footer, loader and favicon share one mark), two-row sticky header (logo, search with icon, cart/wishlist icons with live count badges, profile dropdown with account/orders/wishlist/role-panel/settings/logout; menu row with Home, All Products and database-driven categories), branded loading UI with product-grid skeletons, horizontal filter bar on All Products (no left sidebar), compact product cards 4–5 per row on desktop | ✅ Completed |
| Code optimisation pass — ratings query limited to the products on screen, order history items fetched in one query (no per-order N+1), reviews joined to users instead of a subquery, home/product/API data loaded in parallel, order items batch-inserted with stock/coupon updates together, one shared INR formatter; seed/demo passwords removed from the README, sign-in page and seed script (environment-only, never printed) | ✅ Completed |
| SEO & share basics — site-wide metadata with a title template, Open Graph/Twitter cards and a generated store share image (`app/opengraph-image.tsx`, no image file needed), per-product metadata + schema.org Product JSON-LD from the live product row (name, price in INR, stock, rating only when reviews exist), catalogue/search metadata (search result pages are `noindex`), `/sitemap.xml` generated from the live catalogue (home, catalogue, categories and every product; static pages still served if the database is unreachable) and `/robots.txt` keeping account/panel/checkout/order/API routes out of search results; the public origin comes from `NEXT_PUBLIC_SITE_URL` (falling back to Vercel's deployment URL, then localhost) in one shared `lib/seo.ts` helper — no domain is hardcoded | ✅ Completed |
| Accessibility polish — "Skip to main content" link as the first tab stop on every page, one shared visible keyboard-focus ring in `app/globals.css` (components with their own focus style keep it), `prefers-reduced-motion` support (no pulsing skeletons, hover lifts or zoom for shoppers who ask their device for reduced motion), anchor jumps that land below the sticky header, small grey text darkened from slate-400 to slate-500 for readable contrast (availability amber likewise), larger touch targets (header icons, cart quantity/remove, wishlist/compare card buttons, colour swatches keep their small dot with a bigger hit area, search clear button), checkout shipping fields get visible labels plus `autocomplete` tokens (name/postal-code/street-address/city; sign-in/sign-up get email/current-/new-password), coupon and form errors are announced (`role="alert"`, coupon input `aria-invalid`/`aria-describedby`), cart quantity changes are announced with the product name, header menu marks the current page (`aria-current`), page language is `en-IN` | ✅ Completed |
| Installable app (PWA basics) — web app manifest (`app/manifest.ts`: name, theme/background colours and shortcuts to Products/Search/Cart from the shared branding in `lib/store.ts`), generated PNG icons incl. a maskable icon and Apple touch icon (`app/icons/`, rendered from the same logo mark — no binary image files in the repo), theme colour + Apple web-app metadata, an "Install app" button in the footer that appears only when the browser offers installation (dismissal remembered on the device for 30 days), and a conservative service worker (`public/sw.js`, production only): page navigations are network-first so prices/stock/order status are always live, only immutable build assets and app icons are cached, API/account/checkout/order data is never cached, and a static `/offline` page is shown when the installed app has no connection | ✅ Completed |
| Product quick view — an eye button on every product card (home, All Products, Search, wishlist, recently viewed, related products) opens a modal with the product's photos and thumbnails, price and discount, rating, live stock line, colour swatches (shared with the card, so the colour picked is the one put in the cart), description, and add-to-cart / wishlist / compare, plus a link to the full product page for reviews and related products; it uses the data the card already has (no extra request, no database change), closes on Escape/backdrop/close button, keeps keyboard focus inside the dialog and returns it to the card button, and locks page scroll while open | ✅ Completed |
| Responsive design with loading, error, empty and 404 states | ✅ Completed |

---

## 🛠 Tech Stack

| Area | Technology |
|------|------------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Frontend | React 19, Tailwind CSS 4 |
| Database | PostgreSQL with Drizzle ORM |
| Authentication | JWT (jose) session cookie, bcryptjs password hashing |
| Validation | Zod |
| Image Storage | Cloudinary |
| Tooling | Drizzle Kit (migrations), tsx (seed script) |

---

## ⚙️ Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string (local Postgres, Neon, Supabase, Railway, etc.) |
| `JWT_SECRET` | Long random secret used to sign session cookies |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Optional — only needed for seller/admin image uploads. Without them, the product forms fall back to manual image URLs. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Admin account created by the seed script (email defaults to `admin@example.com`; the password is required and has no default) |
| `DEMO_BUYER_PASSWORD` / `DEMO_SELLER_PASSWORD` | Passwords for the demo buyer/seller accounts created by the seed script (both required, no defaults — choose your own and keep them only in `.env`) |
| `NEXT_PUBLIC_SITE_URL` | Optional — public origin (e.g. `https://shop.example.com`) used for SEO metadata, canonical/Open Graph URLs, `sitemap.xml` and `robots.txt`. Set it once the production URL is known; until then Vercel's deployment URL is used when present, otherwise `http://localhost:3000`. |

### 3. Create the database tables

```bash
npm run db:push        # quick start: push the schema directly
# or
npm run db:generate    # generate SQL migrations
npm run db:migrate     # apply them
```

### 4. Seed the catalogue and users

```bash
npm run db:seed
```

This creates 14 products (owned by the demo seller), sample reviews, an admin
user, a demo buyer (`demo@example.com`) and a demo seller
(`seller@example.com`). Their passwords are the `ADMIN_PASSWORD`,
`DEMO_BUYER_PASSWORD` and `DEMO_SELLER_PASSWORD` values from your `.env` —
the seed refuses to run until all three are set, and no password is printed
or stored in this repository.

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Useful scripts

| Script | Purpose |
|--------|---------|
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run db:studio` | Browse the database in Drizzle Studio |

> **Note:** Pages that read products query PostgreSQL at request time, so the
> app needs a configured `DATABASE_URL` to show the catalogue. If the database
> is not reachable yet, the storefront shows friendly setup instructions
> instead of crashing.

---

## 📂 Project Structure

```text
app/
  page.tsx                 Home page (hero, categories, featured products)
  products/                Product listing (filters) and product detail + reviews
  search/                  Dedicated search page (5 cards per row, relevance ranking, recent searches)
  compare/                 Product comparison page (up to 4 products side by side, shareable ?ids= URL)
  cart/                    Shopping cart page
  checkout/                Checkout flow
  signin/  signup/         Authentication pages
  orders/                  Order history and per-order tracking page (/orders/[id])
  wishlist/                Saved products (wishlist)
  account/                 User profile page (edit name/email, change password) and saved address book (/account/addresses)
  admin/                   Admin management: sellers, revenue, users, orders, coupons, products (admin role only)
  api/
    products/              Product list, detail and reviews APIs
    wishlist/              Wishlist APIs (list, add, remove)
    auth/                  Sign-up, sign-in, sign-out, current-user APIs
    coupons/               Coupon validation API (code + subtotal check)
    search/                Search suggestions API (live autocomplete results)
    orders/                Order creation, history and tracking APIs
    addresses/             Saved address book APIs (list, add, edit, default, delete)
    account/               Profile APIs (edit name/email, change password)
    admin/products/        Admin product CRUD API
    admin/users/           Admin user/seller role API (approve/disable seller)
    admin/orders/          Admin order-status API
    admin/coupons/         Admin coupon create / on-off / delete API
    seller/products/       Seller product CRUD API (own products only)
    upload/                Cloudinary image upload API
components/                Header, Footer, ProductCard, WishlistButton, SearchAutocomplete, ProductImageGallery, cart context, forms
db/
  schema.ts                Drizzle schema (users, products incl. colour variants, orders, order items, reviews, wishlists, coupons)
  index.ts                 Lazy Drizzle client
  seed.ts                  Catalogue / user / coupon seed script
lib/
  auth.ts                  Password hashing, JWT sessions, role guards
  data.ts                  Product, review and order queries
  validation.ts            Zod schemas for API input
  coupons.ts               Coupon lookup, validation and discount maths
  cloudinary.ts            Cloudinary upload helper with fallback
  products-data.ts         Seed catalogue data
  format.ts                INR currency and slug helpers
middleware.ts              Route protection for checkout / orders / account / admin
```

---

## 🔐 Seed Accounts (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@example.com` (or your `ADMIN_EMAIL`) | Your `ADMIN_PASSWORD` from `.env` |
| Buyer | `demo@example.com` | Your `DEMO_BUYER_PASSWORD` from `.env` |
| Seller | `seller@example.com` | Your `DEMO_SELLER_PASSWORD` from `.env` |

Passwords are never hardcoded or printed anywhere in this repository, so a
fresh clone has no usable login until you choose your own in `.env`.

---

## 🎟️ Discount Codes (after seeding)

Shoppers can enter a code at checkout; it is validated against the cart
subtotal and re-checked server-side when the order is placed. The code and
the amount saved are stored on the order and shown in order history.

| Code | Discount | Conditions |
|------|----------|------------|
| `WELCOME10` | 10% off | Min. order ₹499, max. discount ₹500 |
| `FLAT100` | Flat ₹100 off | Min. order ₹999 |
| `SAVE20` | 20% off | Min. order ₹1,499, max. discount ₹1,000 |

New codes can be added to the `coupons` table (percent or flat, with optional
minimum order, discount cap, usage limit and expiry).

---

## 📄 License

Released under the MIT License — see [LICENSE](LICENSE).

## 👨‍💻 Author

**Prince Movaliya** — Full Stack Developer
GitHub: [@princedev467](https://github.com/princedev467) · Portfolio: [protfoliyo-flame.vercel.app](https://protfoliyo-flame.vercel.app/)
