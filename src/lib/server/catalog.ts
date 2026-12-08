import { cache } from "react";
import { connection } from "next/server";
import { PRODUCTS, type Product } from "@/lib/products";
import { PILLARS, TREATMENTS, type Pillar, type PillarId, type Treatment } from "@/lib/site";
import { PRICE_GROUPS, priceItemKey, type PriceGroup } from "@/lib/price-list";
import {
  BRIDAL_ADDONS,
  BRIDAL_PACKAGES,
  BRIDAL_TRADITIONAL,
  BRIDAL_WHITE_WEDDING,
  type BridalAddonRow,
  type BridalPackageRow,
  type BridalTierRow,
} from "@/lib/bridal";
import { EBOOKS, type Ebook } from "@/lib/ebooks";
import { bridalAddonKey, bridalPackageKey, bridalTierKey } from "@/lib/price-sections";
import {
  allImageSlots,
  categorySlotId,
  ebookSlotId,
  mediaUrl,
  productSlotId,
  serviceSlotId,
} from "@/lib/image-slots";
import { getDb } from "./db";

/**
 * Products, services, price lists and photos as the public site should show
 * them: the defaults in src/lib, with the owner's dashboard edits (D1, and
 * photos in R2) on top.
 *
 * Without a database (e.g. a plain `next build`) this returns the defaults.
 * The Cloudflare build sets LF_RUNTIME so these pages render per request and
 * changes show immediately.
 */

export interface SiteImage {
  src: string;
  alt: string;
  /** true when the owner uploaded a replacement */
  custom: boolean;
  /** Pixel size of an uploaded replacement (originals: undefined) */
  width?: number;
  height?: number;
}

export interface BridalPrices {
  traditional: BridalTierRow[];
  whiteWedding: BridalTierRow[];
  packages: BridalPackageRow[];
  addons: BridalAddonRow[];
}

export interface Catalog {
  products: Product[];
  treatments: Treatment[];
  pillars: Pillar[];
  priceGroups: PriceGroup[];
  bridal: BridalPrices;
  ebooks: Ebook[];
  /** Every image slot (see image-slots.ts), resolved */
  images: Record<string, SiteImage>;
}

interface ProductSetting {
  slug: string;
  price_pesewas: number | null;
  in_stock: number;
  description: string | null;
}
interface ServiceSetting {
  slug: string;
  price_guide: string | null;
  deposit_ghs: number | null;
}
interface PriceSetting {
  item_key: string;
  price: string;
}
interface ImageSetting {
  slot: string;
  r2_key: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}

function build(products: ProductSetting[], services: ServiceSetting[], prices: PriceSetting[], imageRows: ImageSetting[]): Catalog {
  const p = new Map(products.map((r) => [r.slug, r]));
  const s = new Map(services.map((r) => [r.slug, r]));
  const l = new Map(prices.map((r) => [r.item_key, r.price]));
  const uploaded = new Map(imageRows.map((r) => [r.slot, r]));

  const images: Record<string, SiteImage> = {};
  for (const slot of allImageSlots()) {
    const row = uploaded.get(slot.id);
    images[slot.id] = row
      ? { src: mediaUrl(row.r2_key), alt: row.alt ?? slot.alt, custom: true, width: row.width ?? undefined, height: row.height ?? undefined }
      : { src: slot.src, alt: slot.alt, custom: false };
  }

  const mergedProducts = PRODUCTS.map((prod): Product => {
    const row = p.get(prod.slug);
    const image = images[productSlotId(prod.slug)]?.src ?? prod.image;
    if (!row) return { ...prod, image, inStock: prod.inStock ?? true };
    return {
      ...prod,
      image,
      price: row.price_pesewas === null ? undefined : row.price_pesewas / 100,
      inStock: row.in_stock === 1,
      description: row.description ?? prod.description,
    };
  });

  const treatments = TREATMENTS.map((t): Treatment => {
    const row = s.get(t.slug);
    const image = images[serviceSlotId(t.slug)]?.src ?? t.image;
    if (!row) return { ...t, image };
    return { ...t, image, priceGuide: row.price_guide ?? t.priceGuide, depositAmount: row.deposit_ghs ?? t.depositAmount };
  });

  const pillars = PILLARS.map(
    (pl): Pillar => ({
      ...pl,
      images: [pl.images[0], images[categorySlotId(pl.id)]?.src ?? pl.images[1]],
      treatments: treatments.filter((t) => t.category === pl.id),
    }),
  );

  const priceGroups = PRICE_GROUPS.map((g): PriceGroup => ({
    ...g,
    items: g.items.map((item) => {
      const key = priceItemKey(g.id, item.name);
      return { ...item, key, price: l.get(key) ?? item.price };
    }),
  }));

  const tier = (table: string) => (r: BridalTierRow): BridalTierRow => ({
    ...r,
    regular: l.get(bridalTierKey(table, r.service, "regular")) ?? r.regular,
    highEnd: l.get(bridalTierKey(table, r.service, "high-end")) ?? r.highEnd,
  });
  const bridal: BridalPrices = {
    traditional: BRIDAL_TRADITIONAL.map(tier("bridal-traditional")),
    whiteWedding: BRIDAL_WHITE_WEDDING.map(tier("bridal-white-wedding")),
    packages: BRIDAL_PACKAGES.map((r) => ({ ...r, price: l.get(bridalPackageKey(r.name, r.tier)) ?? r.price })),
    addons: BRIDAL_ADDONS.map((r) => ({ ...r, price: l.get(bridalAddonKey(r.service)) ?? r.price })),
  };

  const ebooks = EBOOKS.map((b): Ebook => ({ ...b, cover: images[ebookSlotId(b.slug)]?.src ?? b.cover }));

  return { products: mergedProducts, treatments, pillars, priceGroups, bridal, ebooks, images };
}

export const DEFAULT_CATALOG: Catalog = build([], [], [], []);

async function loadCatalog(): Promise<Catalog> {
  if (process.env.LF_RUNTIME === "cloudflare") await connection();
  const db = getDb();
  if (!db) return DEFAULT_CATALOG;
  try {
    const [products, services, prices, imageRows] = await db.batch([
      db.prepare("SELECT slug, price_pesewas, in_stock, description FROM product_settings"),
      db.prepare("SELECT slug, price_guide, deposit_ghs FROM service_settings"),
      db.prepare("SELECT item_key, price FROM price_list_settings"),
      db.prepare("SELECT slot, r2_key, alt, width, height FROM image_settings"),
    ]);
    return build(
      products.results as unknown as ProductSetting[],
      services.results as unknown as ServiceSetting[],
      prices.results as unknown as PriceSetting[],
      imageRows.results as unknown as ImageSetting[],
    );
  } catch (error) {
    // Never take the public site down over a settings problem.
    console.error("Could not load catalog settings; using defaults.", error);
    return DEFAULT_CATALOG;
  }
}

/** Once per request. */
export const getCatalog = cache(loadCatalog);

export async function getPillar(id: string): Promise<Pillar | undefined> {
  return (await getCatalog()).pillars.find((p) => p.id === (id as PillarId));
}

export async function getTreatment(slug: string): Promise<Treatment | undefined> {
  return (await getCatalog()).treatments.find((t) => t.slug === slug);
}

/** One photo slot, resolved (uploaded replacement or the original). */
export async function siteImage(id: string): Promise<SiteImage> {
  const img = (await getCatalog()).images[id];
  if (!img) throw new Error(`Unknown image slot: ${id}`);
  return img;
}
