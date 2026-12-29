import { z } from "zod";
import { MAX_PAGE_SIZE } from "@/lib/pagination";
import { GIFT_MESSAGE_MAX_LENGTH } from "@/lib/gift";

/** Account fields shared by sign-up and the profile page. */
const nameField = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(80);
const emailField = z
  .string()
  .trim()
  .email("Enter a valid email address")
  .max(254);
const newPasswordField = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100);
const currentPasswordField = z.string().min(1, "Enter your current password").max(100);

export const signupSchema = z.object({
  // Account type chosen at sign-up; admin can never be self-selected.
  accountType: z.enum(["buyer", "seller"]).optional().default("buyer"),
  name: nameField,
  email: emailField,
  password: newPasswordField,
});

export const signinSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required"),
});

/**
 * Edit profile (name + email). Changing the email also requires the
 * current password — enforced in lib/profile, which knows the account's
 * present email; a name-only change needs no password.
 */
export const profileUpdateSchema = z.object({
  name: nameField,
  email: emailField,
  currentPassword: z.string().max(100).optional().default(""),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

/** Change password: current password plus a different new one, confirmed. */
export const changePasswordSchema = z
  .object({
    currentPassword: currentPasswordField,
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, "Confirm your new password").max(100),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: "New password must be different from your current password",
    path: ["newPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const productQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  sort: z
    .enum(["newest", "price-asc", "price-desc", "rating", "name"])
    .optional()
    .default("newest"),
  // Catalogue pagination: supplying page (or pageSize) switches the
  // response to one page plus pagination totals; omitting both keeps
  // the original full-list response for existing callers.
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(MAX_PAGE_SIZE).optional(),
});

/** One colour variant: display name, swatch colour, optional own image. */
export const colourVariantSchema = z.object({
  name: z.string().trim().min(1, "Colour name is required").max(40),
  hex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Colour must be a hex value like #1f2937"),
  // Empty string from the form means "no per-colour image".
  imageUrl: z
    .union([z.string().url("Colour image must be a valid URL"), z.literal("")])
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export const productInputSchema = z
  .object({
  name: z.string().min(3).max(160),
  description: z.string().min(10).max(4000),
  price: z.coerce.number().positive("Price must be greater than 0"),
  // Optional compare-at (MRP) price in rupees; empty/null = no discount.
  compareAtPrice: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.coerce
      .number()
      .positive("Compare-at price must be greater than 0")
      .nullable()
  ),
  category: z.string().min(2).max(60),
  imageUrl: z.string().url("Image must be a valid URL"),
  // Extra product-page gallery images (admin form sends one URL per line,
  // parsed to an array before submitting).
  galleryImageUrls: z
    .array(z.string().url("Gallery images must be valid URLs"))
    .max(8, "At most 8 gallery images")
    .optional()
    .default([]),
  // Colour variants the seller/admin defined for this product.
  colourVariants: z
    .array(colourVariantSchema)
    .max(12, "At most 12 colour variants")
    .optional()
    .default([])
    .refine(
      (variants) =>
        new Set(variants.map((v) => v.name.toLowerCase())).size ===
        variants.length,
      "Colour names must be unique"
    ),
  stock: z.coerce.number().int().nonnegative(),
  featured: z.boolean().optional().default(false),
  })
  .refine(
    (v) => v.compareAtPrice === null || v.compareAtPrice > v.price,
    {
      message: "Compare-at price must be higher than the selling price",
      path: ["compareAtPrice"],
    }
  );

export type ProductInput = z.infer<typeof productInputSchema>;

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(3, "Review must be at least 3 characters").max(1000),
});

/** How the reviews on a product page can be ordered. */
export const REVIEW_SORT_OPTIONS = [
  { value: "helpful", label: "Most helpful" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "highest", label: "Highest rated" },
  { value: "lowest", label: "Lowest rated" },
] as const;

export const reviewSortSchema = z
  .enum(["helpful", "newest", "oldest", "highest", "lowest"])
  .default("helpful");

export type ReviewSort = z.infer<typeof reviewSortSchema>;

export const wishlistSchema = z.object({
  productId: z.coerce.number().int().positive(),
});

export const orderItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99),
});

/** Shipping fields shared by checkout and the saved address book. */
export const shippingFields = {
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  address: z.string().trim().min(8, "Address must be at least 8 characters").max(300),
  city: z.string().trim().min(2, "City must be at least 2 characters").max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
};

/** One saved delivery address in the buyer's address book. */
export const addressInputSchema = z.object({
  label: z.string().trim().min(1, "Give this address a label like Home or Office").max(40),
  ...shippingFields,
  isDefault: z.boolean().optional().default(false),
});

export type AddressInput = z.infer<typeof addressInputSchema>;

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
  shippingName: shippingFields.fullName,
  shippingAddress: shippingFields.address,
  shippingCity: shippingFields.city,
  shippingPincode: shippingFields.pincode,
  // When set, checkout also saves this shipping address to the buyer's
  // address book under this label (skipped if an identical one exists).
  // Gift options: wrapping is priced server-side from lib/gift (the
  // client never sends an amount); the message card is free.
  giftWrap: z.boolean().optional().default(false),
  giftMessage: z
    .string()
    .trim()
    .max(
      GIFT_MESSAGE_MAX_LENGTH,
      `Gift message must be ${GIFT_MESSAGE_MAX_LENGTH} characters or fewer`
    )
    .optional()
    .transform((v) => (v ? v : undefined)),
  saveAddressLabel: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v : undefined)),
});

/** Admin: change a user's role (approve/disable seller, promote admin). */
export const adminUserRoleSchema = z.object({
  userId: z.coerce.number().int().positive(),
  role: z.enum(["buyer", "seller", "admin"]),
});

/** Admin: move an order to a new status. */
export const adminOrderStatusSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  status: z.enum(["pending", "paid", "shipped", "delivered", "cancelled"]),
});

/**
 * Admin: create a coupon. Money fields arrive in rupees from the form and
 * are converted to paise by the API; a percent discount is 1-100, a flat
 * discount is a rupee amount.
 */
export const couponInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "Code must be at least 3 characters")
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, "Code may use letters, numbers, - and _")
      .transform((v) => v.toUpperCase()),
    description: z.string().trim().min(3).max(200),
    discountType: z.enum(["percent", "flat"]),
    discountValue: z.coerce.number().positive("Discount must be greater than 0"),
    minOrderRupees: z.coerce.number().nonnegative().optional().default(0),
    maxDiscountRupees: z.coerce.number().positive().optional(),
    maxUses: z.coerce.number().int().positive().optional(),
    expiresAt: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : undefined))
      .refine((v) => v === undefined || !Number.isNaN(Date.parse(v)), "Invalid expiry date"),
  })
  .refine(
    (v) => v.discountType !== "percent" || v.discountValue <= 100,
    "Percent discount cannot exceed 100"
  );

export const couponToggleSchema = z.object({
  couponId: z.coerce.number().int().positive(),
  active: z.boolean(),
});

/** Admin: restock a product by adding units to its current stock. */
export const restockSchema = z.object({
  productId: z.coerce.number().int().positive(),
  addUnits: z.coerce
    .number()
    .int("Units must be a whole number")
    .positive("Add at least 1 unit")
    .max(100000, "That is too many units at once"),
});
