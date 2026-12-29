import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  pgEnum,
  uniqueIndex,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// "user" is the stored value for buyers (see lib/roles.ts); "seller" was
// added for the three-panel role system. Admin is never self-service.
export const roleEnum = pgEnum("role", ["user", "seller", "admin"]);
export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("user"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * One colour variant of a product, managed by its seller (or the admin).
 * `hex` drives the swatch shown on cards and the product page; `imageUrl`
 * is optional — when set, choosing the colour on the product page shows
 * that image first in the gallery.
 */
export interface ColourVariant {
  name: string;
  hex: string;
  imageUrl?: string;
}

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  priceInPaise: integer("price_in_paise").notNull(),
  // Optional compare-at (MRP) price. When set above priceInPaise, cards
  // and the product page show it struck through with a "% off" badge;
  // null means no discount is shown (never invent one).
  compareAtPriceInPaise: integer("compare_at_price_in_paise"),
  category: text("category").notNull(),
  imageUrl: text("image_url").notNull(),
  // Extra gallery views for the product page (main imageUrl stays the
  // catalogue/card image). Empty means the gallery shows imageUrl only
  // (plus derived detail crops for Unsplash images - see lib/product-gallery).
  galleryImageUrls: text("gallery_image_urls")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  // Colour variants (name + swatch hex + optional per-colour image).
  // Empty array means the product has no colour options.
  colourVariants: jsonb("colour_variants")
    .$type<ColourVariant[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  stock: integer("stock").notNull().default(0),
  // Owning seller; null means a store product managed by the admin.
  sellerId: integer("seller_id").references(() => users.id, {
    onDelete: "set null",
  }),
  featured: boolean("featured").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  status: orderStatusEnum("status").notNull().default("pending"),
  totalInPaise: integer("total_in_paise").notNull(),
  couponCode: text("coupon_code"),
  discountInPaise: integer("discount_in_paise").notNull().default(0),
  // Gift options chosen at checkout: wrapping for the whole order and
  // an optional free message card. The fee charged is stored on the
  // order so totals stay honest if the wrap fee changes later.
  giftWrap: boolean("gift_wrap").notNull().default(false),
  giftWrapFeeInPaise: integer("gift_wrap_fee_in_paise").notNull().default(0),
  giftMessage: text("gift_message"),
  paymentMethod: text("payment_method").notNull().default("card"),
  paymentStatus: text("payment_status").notNull().default("paid"),
  shippingName: text("shipping_name").notNull(),
  shippingAddress: text("shipping_address").notNull(),
  shippingCity: text("shipping_city").notNull(),
  shippingPincode: text("shipping_pincode").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  priceInPaise: integer("price_in_paise").notNull(),
});

export const wishlists = pgTable(
  "wishlists",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("wishlists_user_product_idx").on(table.userId, table.productId)]
);

/**
 * A buyer's saved delivery address (address book). Exactly one address
 * per buyer may be the default — enforced by the partial unique index
 * below and by lib/addresses clearing the old default in the same
 * transaction. Orders keep their own copy of the shipping fields, so
 * editing or deleting a saved address never changes a past order.
 */
export const savedAddresses = pgTable(
  "saved_addresses",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Short name the buyer gives the address, e.g. "Home" or "Office".
    label: text("label").notNull(),
    fullName: text("full_name").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    pincode: text("pincode").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("saved_addresses_one_default_idx")
      .on(table.userId)
      .where(sql`${table.isDefault}`),
  ]
);

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * One buyer's "helpful" vote on a review. The unique index means a
 * buyer can vote for a review at most once (clicking again removes
 * the vote); votes disappear with the review or the voter.
 */
export const reviewHelpfulVotes = pgTable(
  "review_helpful_votes",
  {
    id: serial("id").primaryKey(),
    reviewId: integer("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("review_helpful_votes_review_user_idx").on(
      table.reviewId,
      table.userId
    ),
  ]
);

export const couponTypeEnum = pgEnum("coupon_type", ["percent", "flat"]);

export const coupons = pgTable(
  "coupons",
  {
    id: serial("id").primaryKey(),
    // Uppercase code the shopper types at checkout, e.g. WELCOME10.
    code: text("code").notNull().unique(),
    description: text("description").notNull(),
    // "percent" = discountValue is a percentage (1-100);
    // "flat" = discountValue is a fixed amount in paise.
    discountType: couponTypeEnum("discount_type").notNull(),
    discountValue: integer("discount_value").notNull(),
    // Minimum order subtotal (paise) before the coupon applies.
    minOrderInPaise: integer("min_order_in_paise").notNull().default(0),
    // Cap on the discount (paise); null means no cap.
    maxDiscountInPaise: integer("max_discount_in_paise"),
    // Total redemptions allowed; null means unlimited.
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    active: boolean("active").notNull().default(true),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("coupons_code_idx").on(table.code)]
);

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  reviews: many(reviews),
  wishlists: many(wishlists),
  savedAddresses: many(savedAddresses),
  reviewHelpfulVotes: many(reviewHelpfulVotes),
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  seller: one(users, { fields: [products.sellerId], references: [users.id] }),
  reviews: many(reviews),
  orderItems: many(orderItems),
  wishlists: many(wishlists),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const wishlistsRelations = relations(wishlists, ({ one }) => ({
  user: one(users, {
    fields: [wishlists.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [wishlists.productId],
    references: [products.id],
  }),
}));

export const savedAddressesRelations = relations(savedAddresses, ({ one }) => ({
  user: one(users, {
    fields: [savedAddresses.userId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  helpfulVotes: many(reviewHelpfulVotes),
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type WishlistItem = typeof wishlists.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export const reviewHelpfulVotesRelations = relations(
  reviewHelpfulVotes,
  ({ one }) => ({
    review: one(reviews, {
      fields: [reviewHelpfulVotes.reviewId],
      references: [reviews.id],
    }),
    user: one(users, {
      fields: [reviewHelpfulVotes.userId],
      references: [users.id],
    }),
  })
);

export type ReviewHelpfulVote = typeof reviewHelpfulVotes.$inferSelect;
export type SavedAddress = typeof savedAddresses.$inferSelect;
