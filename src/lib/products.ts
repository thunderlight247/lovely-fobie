import { WHATSAPP_NUMBER } from "./site";

/**
 * Retail products sold at the studio.
 *
 * These are the defaults. Once the site runs on Cloudflare, the owner sets
 * prices, stock and descriptions in the Studio Desk (/admin/catalog), which
 * override these values (see src/lib/server/catalog.ts). The checkout API
 * always charges the server-side price, whatever the browser sends.
 * Products without a price keep "Price on request" + WhatsApp ordering.
 */
export interface Product {
  slug: string;
  name: string;
  /** One or two sentences: what it is and who it suits. */
  description: string;
  image: string;
  /** Shown in the home page "Best Sellers" band. */
  featured?: boolean;
  /** Price in GHS. Leave out to sell by WhatsApp only. */
  price?: number;
  /** False hides "Buy Now" and shows "Out of stock". Default true. */
  inStock?: boolean;
  /** Hidden from the website (dashboard only) */
  hidden?: boolean;
  /** Added from the Studio Desk rather than shipped in this file */
  custom?: boolean;
  /** Extra photos added from the Studio Desk (shown after the main photo) */
  morePhotos?: { src: string; alt: string }[];
}

export const PRODUCTS: readonly Product[] = [
  {
    slug: "leave-in-conditioner",
    name: "iam Naturals Leave-In Conditioner",
    description:
      "A creamy leave-in with aloe vera that softens, detangles and holds in moisture after washing. The first layer of your LOC or LCO moisture routine.",
    image: "/images/lf/p-leave-in-conditioner.jpg",
    featured: true,
  },
  {
    slug: "hydrating-mist",
    name: "iam Naturals Hydrating Hair Mist",
    description:
      "A light spray-on mist for all hair types that refreshes and re-hydrates dry strands between wash days without weighing hair down.",
    image: "/images/lf/p-hydrating-mist.jpg",
    featured: true,
  },
  {
    slug: "heat-protector",
    name: "CSCR Heat Protector Spray (150 ml)",
    description:
      "Mist on before blow-drying, pressing or curling. Shields hair from heat up to 230°C (450°F) and leaves it smooth and shiny.",
    image: "/images/lf/p-heat-protector.jpg",
    featured: true,
  },
  {
    slug: "hair-food",
    name: "Blue Magic Hair Food",
    description:
      "A classic hair and scalp grease with vitamin E, wheat germ oil and coconut oil that seals in moisture and helps prevent breakage and split ends.",
    image: "/images/lf/p-hair-food.jpg",
    featured: true,
  },
  {
    slug: "tresemme-conditioner",
    name: "TRESemmé Rich Moisture Conditioner (500 ml)",
    description:
      "A rich, vitamin E conditioner that softens dry hair and gives the slip you need for easier detangling on wash day.",
    image: "/images/lf/p-tresemme-conditioner.jpg",
  },
  {
    slug: "olive-oil-mousse",
    name: "ORS Olive Oil Wrap/Set Mousse (207 ml)",
    description:
      "A conditioning styling mousse for twist-outs, wrap sets and roller sets. Adds hold, shine and definition without a crunchy feel.",
    image: "/images/lf/p-olive-oil-mousse.jpg",
  },
  {
    slug: "satin-bonnet",
    name: "Satin Hair Bonnet",
    description:
      "A quilted bonnet to wear to bed. It protects your style overnight and cuts down the friction that causes frizz, dryness and breakage.",
    image: "/images/lf/p-satin-bonnet.jpg",
  },
  {
    slug: "detangling-brush",
    name: "Detangling Brush",
    description:
      "A hand-shaped detangling brush that works through knots with less pulling. Use on damp, conditioned hair, from the ends up to the roots.",
    image: "/images/lf/p-detangling-brush.jpg",
  },
  {
    slug: "vented-brush",
    name: "Vented Detangling Paddle Brush",
    description:
      "An open, vented paddle brush for gentle detangling and faster blow-drying. Kind to coils, curls and relaxed hair alike.",
    image: "/images/lf/p-vented-brush.jpg",
  },
  // Added 16 Dec 2026 from the owner's photos (Studio Desk upload was down).
  // Prices are set in the Studio Desk; until then they sell by WhatsApp.
  {
    slug: "wide-tooth-comb",
    name: "Wide-Tooth Detangling Comb",
    description:
      "A wide-tooth comb for gently working through wet or conditioned hair, from the ends up, with less pulling and breakage.",
    image: "/images/lf/p-wide-tooth-comb.jpg",
  },
  {
    slug: "hemani-avocado-oil",
    name: "Hemani Avocado Oil",
    description:
      "A light avocado oil to seal in moisture on hair and scalp, or to add a few drops to your conditioner or skin routine.",
    image: "/images/lf/p-hemani-avocado-oil.jpg",
  },
  {
    slug: "silicone-scrub-brush",
    name: "Silicone Face and Body Scrub Brush",
    description:
      "A soft silicone brush with a long handle for gentle cleansing and exfoliating. Easy to rinse and quick to dry.",
    image: "/images/lf/p-silicone-scrub-brush.jpg",
  },
  {
    slug: "applicator-bottle-comb",
    name: "Root Applicator Bottle with Comb",
    description:
      "A squeeze bottle with a comb tip that puts oils, treatments and colour straight onto the scalp along each parting.",
    image: "/images/lf/p-applicator-bottle-comb.jpg",
  },
  {
    slug: "angled-brow-brush",
    name: "Angled Brow Brush with Spoolie",
    description:
      "A two-ended brow tool: the angled brush fills and shapes, the spoolie blends and grooms brows into place.",
    image: "/images/lf/p-angled-brow-brush.jpg",
  },
  {
    slug: "american-touch-coconut-conditioner",
    name: "American Touch Essence of Coconut Hydrate Conditioner",
    description:
      "A coconut conditioner that softens and hydrates after washing. Pairs with the American Touch hydrating shampoo.",
    image: "/images/lf/p-american-touch-coconut-conditioner.jpg",
  },
  {
    slug: "aphogee-hair-care-set",
    name: "ApHogee Hair Care Set (4 bottles)",
    description:
      "ApHogee Shampoo for Damaged Hair, Two-Step Protein Treatment, Balancing Moisturizer and ProVitamin Leave-In Conditioner together.",
    image: "/images/lf/p-aphogee-hair-care-set.jpg",
  },
  {
    slug: "aphogee-shampoo-damaged-hair",
    name: "ApHogee Shampoo for Damaged Hair (473 ml)",
    description:
      "A gentle cleansing shampoo for weak or damaged hair that restores shine. Use before an ApHogee protein treatment.",
    image: "/images/lf/p-aphogee-shampoo-damaged-hair.jpg",
  },
  {
    slug: "jam-naturals-hair-growth-serum",
    name: "Jam Naturals Hair Growth Serum (50 ml)",
    description:
      "A light scalp serum for all hair types with a nozzle tip that puts it right on the scalp along each parting.",
    image: "/images/lf/p-jam-naturals-hair-growth-serum.jpg",
  },
  {
    slug: "bioaqua-facial-masks",
    name: "Bioaqua Facial Sheet Mask (Rose or Blueberry)",
    description:
      "Single-use sheet masks: Rose Essence to brighten, Blueberry to moisturise. Smooth on clean skin and relax for 15 to 20 minutes.",
    image: "/images/lf/p-bioaqua-facial-masks.jpg",
  },
  {
    slug: "satin-sleep-bonnet",
    name: "Satin Sleep Bonnet",
    description:
      "A soft satin bonnet with an elastic band that protects your hair and style overnight and helps it hold moisture.",
    image: "/images/lf/p-satin-sleep-bonnet.jpg",
  },
  {
    slug: "mizani-moisture-fusion-set",
    name: "Mizani Moisture Fusion Hair Care Set",
    description:
      "Mizani Moisture Fusion clarifying and moisture-rich shampoos and hair mask, with 25 Miracle Milk leave-in, for deep hydration on all textures.",
    image: "/images/lf/p-mizani-moisture-fusion-set.jpg",
  },
];

/**
 * Photos for products added from the Studio Desk, by slug, while photo uploads
 * there are not working. An uploaded photo still takes priority.
 */
export const CUSTOM_PRODUCT_PHOTOS: Readonly<Record<string, string>> = {
  "american-touch-hydrating-shampoo": "/images/lf/p-american-touch-coconut-shampoo.jpg",
};

export function productOrderUrl(product: Product, whatsappDigits: string = WHATSAPP_NUMBER): string {
  return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hello Lovely Fobie Glam! I would like to order: ${product.name}. Is it available?`,
  )}`;
}

export const MAX_ORDER_QUANTITY = 10;

/** Finds a product in a list (pass the merged catalog list on the server). */
export function findProduct(slug: unknown, products: readonly Product[] = PRODUCTS): Product | undefined {
  return products.find((p) => p.slug === slug);
}

/** Pesewas for `quantity` of a priced product (integer maths, no float drift). */
export function productTotalPesewas(product: Product, quantity: number): number | null {
  if (product.price === undefined || product.inStock === false || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ORDER_QUANTITY) {
    return null;
  }
  return Math.round(product.price * 100) * quantity;
}

export function formatGhs(amount: number): string {
  return `GHS ${amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
