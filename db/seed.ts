/**
 * Seed script - run with:  npm run db:seed
 * Requires DATABASE_URL in .env (tsx reads it via --env-file flag in the
 * package.json script environment, or export it in your shell).
 * Creates the admin, demo buyer and demo seller accounts and the product
 * catalogue (seed products are assigned to the demo seller).
 * Account passwords come from the environment only (ADMIN_PASSWORD,
 * DEMO_BUYER_PASSWORD, DEMO_SELLER_PASSWORD in .env) — they are never
 * hardcoded here or printed, so this public file holds no usable login.
 */
import bcrypt from "bcryptjs";
import { getDb } from "./index";
import { products, users, reviews, coupons } from "./schema";
import { SEED_PRODUCTS, SEED_REVIEWS, seedGalleryImageUrls } from "../lib/products-data";
import { eq } from "drizzle-orm";

/** Starter discount codes shoppers can use at checkout. */
const SEED_COUPONS = [
  {
    code: "WELCOME10",
    description: "10% off your first order (min. order ₹499, max. discount ₹500)",
    discountType: "percent" as const,
    discountValue: 10,
    minOrderInPaise: 49900,
    maxDiscountInPaise: 50000,
    maxUses: null,
    active: true,
  },
  {
    code: "FLAT100",
    description: "Flat ₹100 off orders over ₹999",
    discountType: "flat" as const,
    discountValue: 10000,
    minOrderInPaise: 99900,
    maxDiscountInPaise: null,
    maxUses: null,
    active: true,
  },
  {
    code: "SAVE20",
    description: "20% off orders over ₹1,499 (max. discount ₹1,000)",
    discountType: "percent" as const,
    discountValue: 20,
    minOrderInPaise: 149900,
    maxDiscountInPaise: 100000,
    maxUses: null,
    active: true,
  },
] as const;

function requiredPassword(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 8) {
    throw new Error(
      `${name} must be set in .env (at least 8 characters) before seeding. ` +
        "Seed passwords are never hardcoded."
    );
  }
  return value;
}

async function main() {
  // Fail before any writes if a seed password is missing.
  const adminPassword = requiredPassword("ADMIN_PASSWORD");
  const demoPassword = requiredPassword("DEMO_BUYER_PASSWORD");
  const sellerPassword = requiredPassword("DEMO_SELLER_PASSWORD");

  const db = getDb();
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@example.com";

  const [adminHash, demoHash, sellerHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(demoPassword, 10),
    bcrypt.hash(sellerPassword, 10),
  ]);
  await db
    .insert(users)
    .values({
      name: "Store Admin",
      email: adminEmail,
      passwordHash: adminHash,
      role: "admin",
    })
    .onConflictDoUpdate({ target: users.email, set: { role: "admin" } });
  console.log(`Admin user ready: ${adminEmail}`);

  await db
    .insert(users)
    .values({
      name: "Demo Buyer",
      email: "demo@example.com",
      passwordHash: demoHash,
      role: "user",
    })
    .onConflictDoUpdate({ target: users.email, set: { role: "user" } });
  console.log("Demo buyer ready: demo@example.com");

  const [seller] = await db
    .insert(users)
    .values({
      name: "Demo Seller",
      email: "seller@example.com",
      passwordHash: sellerHash,
      role: "seller",
    })
    .onConflictDoUpdate({ target: users.email, set: { role: "seller" } })
    .returning();
  console.log("Demo seller ready: seller@example.com");

  for (const p of SEED_PRODUCTS) {
    await db
      .insert(products)
      .values({
        name: p.name,
        slug: p.slug,
        description: p.description,
        priceInPaise: Math.round(p.price * 100),
        compareAtPriceInPaise:
          p.compareAtPrice != null ? Math.round(p.compareAtPrice * 100) : null,
        category: p.category,
        imageUrl: p.imageUrl,
        galleryImageUrls: seedGalleryImageUrls(p),
        colourVariants: p.colourVariants ?? [],
        stock: p.stock,
        featured: p.featured,
        sellerId: seller.id,
      })
      .onConflictDoUpdate({
        target: products.slug,
        // Backfill gallery views and seller ownership for products seeded
        // before those features existed, without overwriting other edits.
        set: {
          galleryImageUrls: seedGalleryImageUrls(p),
          colourVariants: p.colourVariants ?? [],
          compareAtPriceInPaise:
            p.compareAtPrice != null
              ? Math.round(p.compareAtPrice * 100)
              : null,
          sellerId: seller.id,
        },
      });
  }
  console.log(`Seeded ${SEED_PRODUCTS.length} products.`);

  for (const c of SEED_COUPONS) {
    await db
      .insert(coupons)
      .values({
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderInPaise: c.minOrderInPaise,
        maxDiscountInPaise: c.maxDiscountInPaise,
        maxUses: c.maxUses,
        active: c.active,
      })
      .onConflictDoNothing({ target: coupons.code });
  }
  console.log(`Seeded ${SEED_COUPONS.length} coupons (WELCOME10, FLAT100, SAVE20).`);

  const [demoUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, "demo@example.com"));
  if (demoUser) {
    const all = await db.select().from(products);
    for (const r of SEED_REVIEWS) {
      const product = all.find((p) => p.slug === r.productSlug);
      if (!product) continue;
      await db.insert(reviews).values({
        productId: product.id,
        userId: demoUser.id,
        rating: r.rating,
        comment: r.comment,
      });
    }
    console.log(`Seeded ${SEED_REVIEWS.length} reviews.`);
  }

  console.log("Seed complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
