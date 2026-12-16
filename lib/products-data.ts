export interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  /** Price in INR (rupees). Converted to paise when seeded. */
  price: number;
  /** Optional compare-at (MRP) price in INR; shows a "% off" badge. */
  compareAtPrice?: number;
  category: string;
  imageUrl: string;
  /** Extra gallery views; derived from imageUrl when omitted (see below). */
  galleryImageUrls?: string[];
  /** Colour variants with swatches (and optional per-colour images). */
  colourVariants?: { name: string; hex: string; imageUrl?: string }[];
  stock: number;
  featured: boolean;
}

export const CATEGORIES = [
  "Electronics",
  "Fashion",
  "Home & Kitchen",
  "Fitness",
  "Books",
] as const;

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: "Aurora Wireless Noise-Cancelling Headphones",
    slug: "aurora-wireless-headphones",
    description:
      "Over-ear headphones with active noise cancellation, 40-hour battery life, Bluetooth 5.3 and plush memory-foam cushions for all-day listening.",
    price: 7999,
    compareAtPrice: 10999,
    category: "Electronics",
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=80",
    stock: 42,
    featured: true,
    colourVariants: [
      { name: "Midnight Black", hex: "#111827" },
      { name: "Pearl White", hex: "#f8fafc" },
      { name: "Ocean Blue", hex: "#2563eb" },
    ],
  },
  {
    name: "PulseFit Smart Watch Series 5",
    slug: "pulsefit-smart-watch-series-5",
    description:
      "AMOLED display, heart-rate and SpO2 tracking, GPS, sleep insights and 10-day battery life in a lightweight aluminium case.",
    price: 12999,
    compareAtPrice: 16999,
    category: "Electronics",
    imageUrl:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80",
    stock: 35,
    featured: true,
  },
  {
    name: "Nebula 4K Action Camera",
    slug: "nebula-4k-action-camera",
    description:
      "Waterproof 4K60 action camera with electronic stabilisation, dual screens and voice control - built for travel and adventure.",
    price: 18999,
    category: "Electronics",
    imageUrl:
      "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=900&q=80",
    stock: 18,
    featured: false,
  },
  {
    name: "MechType RGB Mechanical Keyboard",
    slug: "mechtype-rgb-mechanical-keyboard",
    description:
      "Hot-swappable mechanical keyboard with tactile switches, per-key RGB, aluminium frame and USB-C / Bluetooth dual connectivity.",
    price: 5499,
    category: "Electronics",
    imageUrl:
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900&q=80",
    stock: 57,
    featured: false,
  },
  {
    name: "Classic Cotton Crew-Neck T-Shirt (Pack of 3)",
    slug: "classic-cotton-tshirt-pack-3",
    description:
      "Breathable 220 GSM combed-cotton t-shirts in three everyday colours. Pre-shrunk, bio-washed and cut for a regular comfortable fit.",
    price: 1499,
    compareAtPrice: 2499,
    category: "Fashion",
    imageUrl:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80",
    stock: 120,
    featured: false,
    colourVariants: [
      { name: "White", hex: "#ffffff" },
      { name: "Black", hex: "#111827" },
      { name: "Navy", hex: "#1e3a8a" },
    ],
  },
  {
    name: "Urban Runner Sneakers",
    slug: "urban-runner-sneakers",
    description:
      "Lightweight knit sneakers with responsive foam cushioning and a high-grip outsole - equally at home on morning runs and city streets.",
    price: 3999,
    compareAtPrice: 5999,
    category: "Fashion",
    imageUrl:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80",
    stock: 64,
    featured: true,
    colourVariants: [
      { name: "Crimson Red", hex: "#dc2626" },
      { name: "Charcoal", hex: "#374151" },
      { name: "White", hex: "#ffffff" },
    ],
  },
  {
    name: "Milano Leather Wallet",
    slug: "milano-leather-wallet",
    description:
      "Full-grain leather bifold wallet with RFID shielding, 8 card slots and a separate currency compartment. Ages beautifully with use.",
    price: 1999,
    category: "Fashion",
    imageUrl:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?w=900&q=80",
    stock: 85,
    featured: false,
    colourVariants: [
      { name: "Tan Brown", hex: "#92400e" },
      { name: "Black", hex: "#111827" },
    ],
  },
  {
    name: "AromaBrew Pour-Over Coffee Set",
    slug: "aromabrew-pour-over-coffee-set",
    description:
      "Borosilicate glass carafe, precision gooseneck kettle and reusable steel filter for cafe-quality pour-over coffee at home.",
    price: 2999,
    category: "Home & Kitchen",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&q=80",
    stock: 40,
    featured: true,
  },
  {
    name: "Lumen Ceramic Table Lamp",
    slug: "lumen-ceramic-table-lamp",
    description:
      "Hand-finished ceramic table lamp with a linen shade and warm 2700K glow - a calm accent for desks, bedsides and reading corners.",
    price: 2499,
    category: "Home & Kitchen",
    imageUrl:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&q=80",
    stock: 29,
    featured: false,
    colourVariants: [
      { name: "Cream", hex: "#fef3c7" },
      { name: "Sage", hex: "#84cc16" },
      { name: "Terracotta", hex: "#c2410c" },
    ],
  },
  {
    name: "ErgoComfort Office Chair",
    slug: "ergocomfort-office-chair",
    description:
      "Ergonomic chair with adjustable lumbar support, breathable mesh back, 4D armrests and a reinforced base rated for daily 10-hour use.",
    price: 11999,
    category: "Home & Kitchen",
    imageUrl:
      "https://images.unsplash.com/photo-1592078615290-033ee584e267?w=900&q=80",
    stock: 15,
    featured: false,
  },
  {
    name: "FlexPro Adjustable Dumbbell 24kg",
    slug: "flexpro-adjustable-dumbbell-24kg",
    description:
      "Space-saving adjustable dumbbell from 2.5kg to 24kg with one-hand weight selection and a steel core with knurled grip.",
    price: 9999,
    compareAtPrice: 13999,
    category: "Fitness",
    imageUrl:
      "https://images.unsplash.com/photo-1638536532686-d610adfc8e5c?w=900&q=80",
    stock: 22,
    featured: true,
  },
  {
    name: "ZenFlow Pro Yoga Mat 6mm",
    slug: "zenflow-pro-yoga-mat",
    description:
      "Extra-thick 6mm anti-skid yoga mat with alignment lines, carry strap and sweat-resistant surface for daily practice.",
    price: 1299,
    compareAtPrice: 1999,
    category: "Fitness",
    imageUrl:
      "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=900&q=80",
    stock: 95,
    featured: false,
  },
  {
    name: "Atomic Habits - James Clear",
    slug: "atomic-habits-james-clear",
    description:
      "The bestselling guide to building good habits and breaking bad ones with tiny, practical changes that compound into remarkable results.",
    price: 499,
    category: "Books",
    imageUrl:
      "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=900&q=80",
    stock: 200,
    featured: false,
  },
  {
    name: "The Design of Everyday Things - Don Norman",
    slug: "design-of-everyday-things",
    description:
      "A classic on human-centred design - why some products delight and others frustrate, and how good design makes technology usable.",
    price: 650,
    category: "Books",
    imageUrl:
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=900&q=80",
    stock: 150,
    featured: false,
  },
];

export const SEED_REVIEWS: { productSlug: string; rating: number; comment: string }[] = [
  { productSlug: "aurora-wireless-headphones", rating: 5, comment: "Noise cancellation is excellent for office calls and the battery easily lasts a week." },
  { productSlug: "aurora-wireless-headphones", rating: 4, comment: "Great sound quality. Slightly tight for the first few days, then very comfortable." },
  { productSlug: "pulsefit-smart-watch-series-5", rating: 5, comment: "Accurate tracking and the display is bright even in sunlight. Very happy with it." },
  { productSlug: "urban-runner-sneakers", rating: 4, comment: "Light and comfortable for daily runs. Sizing is true to the chart." },
  { productSlug: "aromabrew-pour-over-coffee-set", rating: 5, comment: "My morning coffee tastes noticeably better. The kettle pours very precisely." },
  { productSlug: "flexpro-adjustable-dumbbell-24kg", rating: 5, comment: "Replaced a full rack of dumbbells. Weight switching is quick and solid." },
];

/**
 * Gallery views for a seed product: the main image plus two detail crops.
 * Unsplash (imgix) URLs support crop parameters, so the extra views are
 * genuine closer/different crops of the same photo rather than other
 * products' pictures. Non-Unsplash images return just the main image.
 */
export function seedGalleryImageUrls(product: SeedProduct): string[] {
  if (product.galleryImageUrls?.length) return product.galleryImageUrls;
  try {
    const url = new URL(product.imageUrl);
    if (url.hostname !== "images.unsplash.com") return [];
    const crop = (params: Record<string, string>) => {
      const u = new URL(product.imageUrl);
      u.searchParams.set("w", "1200");
      u.searchParams.set("fit", "crop");
      for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
      return u.toString();
    };
    return [
      crop({ h: "1200", crop: "entropy" }),
      crop({ h: "900", crop: "top" }),
      crop({ h: "900", crop: "bottom" }),
    ];
  } catch {
    return [];
  }
}
