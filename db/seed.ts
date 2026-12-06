/**
 * Seed script - run with:  npm run db:seed
 * Requires DATABASE_URL in .env (tsx reads it via --env-file flag in the
 * package.json script environment, or export it in your shell).
 * Creates the admin user, a demo customer and the product catalogue.
 */
import bcrypt from "bcryptjs";
import { getDb } from "./index";
import { products, users, reviews } from "./schema";
import { SEED_PRODUCTS, SEED_REVIEWS } from "../lib/products-data";
import { eq } from "drizzle-orm";

async function main() {
  const db = getDb();

  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@example.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin12345";

  const adminHash = await bcrypt.hash(adminPassword, 10);
  await db
    .insert(users)
    .values({
      name: "Store Admin",
      email: adminEmail,
      passwordHash: adminHash,
      role: "admin",
    })
    .onConflictDoNothing({ target: users.email });
  console.log(`Admin user ready: ${adminEmail}`);

  const demoHash = await bcrypt.hash("demo12345", 10);
  await db
    .insert(users)
    .values({
      name: "Demo Customer",
      email: "demo@example.com",
      passwordHash: demoHash,
      role: "user",
    })
    .onConflictDoNothing({ target: users.email });
  console.log("Demo customer ready: demo@example.com / demo12345");

  for (const p of SEED_PRODUCTS) {
    await db
      .insert(products)
      .values({
        name: p.name,
        slug: p.slug,
        description: p.description,
        priceInPaise: Math.round(p.price * 100),
        category: p.category,
        imageUrl: p.imageUrl,
        stock: p.stock,
        featured: p.featured,
      })
      .onConflictDoNothing({ target: products.slug });
  }
  console.log(`Seeded ${SEED_PRODUCTS.length} products.`);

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
