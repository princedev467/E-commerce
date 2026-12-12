import { z } from "zod";

export const signupSchema = z.object({
  // Account type chosen at sign-up; admin can never be self-selected.
  accountType: z.enum(["buyer", "seller"]).optional().default("buyer"),
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const signinSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const productQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  sort: z
    .enum(["newest", "price-asc", "price-desc", "rating", "name"])
    .optional()
    .default("newest"),
});

export const productInputSchema = z.object({
  name: z.string().min(3).max(160),
  description: z.string().min(10).max(4000),
  price: z.coerce.number().positive("Price must be greater than 0"),
  category: z.string().min(2).max(60),
  imageUrl: z.string().url("Image must be a valid URL"),
  // Extra product-page gallery images (admin form sends one URL per line,
  // parsed to an array before submitting).
  galleryImageUrls: z
    .array(z.string().url("Gallery images must be valid URLs"))
    .max(8, "At most 8 gallery images")
    .optional()
    .default([]),
  stock: z.coerce.number().int().nonnegative(),
  featured: z.boolean().optional().default(false),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(3, "Review must be at least 3 characters").max(1000),
});

export const wishlistSchema = z.object({
  productId: z.coerce.number().int().positive(),
});

export const orderItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99),
});

export const checkoutSchema = z.object({
  items: z.array(orderItemSchema).min(1, "Cart is empty"),
  paymentMethod: z.enum(["card", "upi", "cod"]).default("card"),
  // Optional coupon code typed at checkout; re-validated server-side
  // against the live catalogue before any discount is applied.
  couponCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v.toUpperCase() : undefined)),
  shippingName: z.string().min(2).max(80),
  shippingAddress: z.string().min(8).max(300),
  shippingCity: z.string().min(2).max(60),
  shippingPincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
});
