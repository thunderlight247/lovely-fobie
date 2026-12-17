/**
 * Guidance shown to clients while they choose: which hair treatment suits
 * which need, and the skincare products our pharmacist may recommend.
 * Client-safe. Services and products are referred to by slug or name match,
 * so names and prices edited in the Studio Desk still show correctly.
 */

export interface HairGuideRow {
  /** What the client is dealing with */
  need: string;
  /** Services that suit it, by slug (in order of the studio's advice) */
  slugs: readonly string[];
}

export const HAIR_GUIDE_TITLE = "Not sure which treatment to choose?";
export const HAIR_GUIDE_INTRO = "Find what your hair needs most, then tap the treatment we recommend for it.";

export const HAIR_GUIDE: readonly HairGuideRow[] = [
  { need: "Scalp issues such as dandruff", slugs: ["scalp-treatment"] },
  { need: "Severe hair breakage", slugs: ["aphogee-protein", "organic-protein"] },
  { need: "Extremely dry, hard-to-manage hair", slugs: ["deep-moisture"] },
  { need: "Detoxifying your hair and scalp", slugs: ["bentonite-clay", "deep-moisture"] },
  { need: "Organic care to promote growth and improve hair health", slugs: ["ayurvedic-protein"] },
];

export const HAIR_GUIDE_NOTE_TITLE = "Your treatment is confirmed at your visit";
export const HAIR_GUIDE_NOTE =
  "Before we begin, our team assesses your hair and scalp. If a different treatment would serve your hair's condition or your goals better, we will explain why and agree any change, and its price, with you before we start.";

/* ------------------------------------------------------------------ */

export interface SkinProductPick {
  /** Why the pharmacist may suggest it */
  use: string;
  /** Finds the product in the live catalogue (Studio Desk products have generated slugs). */
  match: (p: { slug: string; name: string }) => boolean;
}

const has = (text: string, ...words: string[]) => words.every((w) => text.toLowerCase().includes(w));

export const SKIN_PRODUCT_PICKS: readonly SkinProductPick[] = [
  {
    use: "A simple 3-step routine: cleanse, moisturise and protect with SPF 50",
    match: (p) => has(p.slug, "uncover") || has(p.name, "uncover"),
  },
  {
    use: "For dull and extremely dry skin",
    match: (p) => p.slug === "bioaqua-facial-masks" || has(p.name, "bioaqua"),
  },
  {
    use: "Daily deep skin cleansing",
    match: (p) => has(p.name, "blossom", "cleansing") || has(p.name, "mushy"),
  },
];

export const SKIN_NOTE_TITLE = "Product recommendations";
export const SKIN_NOTE =
  "During your consultation, our pharmacist may recommend products suited to your skin's condition and the results you want. Recommendations are entirely optional: your booking covers the consultation, and you are under no obligation to buy.";

export interface RecommendedProduct {
  slug: string;
  name: string;
  image: string;
  /** Price in GHS, when sold online */
  price?: number;
  inStock: boolean;
  use: string;
}

/** The recommended products that are on the website now, in the studio's order. */
export function skinProductPicks(products: readonly { slug: string; name: string; image: string; price?: number; inStock?: boolean }[]): RecommendedProduct[] {
  return SKIN_PRODUCT_PICKS.flatMap((pick) => {
    const p = products.find(pick.match);
    return p ? [{ slug: p.slug, name: p.name, image: p.image, price: p.price, inStock: p.inStock !== false, use: pick.use }] : [];
  });
}

/** Link to a product's card on the Products page. */
export function productAnchor(slug: string): string {
  return `/products#product-${slug}`;
}
