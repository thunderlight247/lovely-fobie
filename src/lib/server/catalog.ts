import { cache } from "react";
import { connection } from "next/server";
import { PRODUCTS, type Product } from "@/lib/products";
import { PILLARS, TREATMENTS, type Pillar, type PillarId, type Treatment } from "@/lib/site";
import { PRICE_GROUPS, priceItemKey, type PriceGroup } from "@/lib/price-list";
import { getDb } from "./db";

/**
 * Products, services and the price list as the public site should show them:
 * the defaults in src/lib, with the owner's dashboard edits (D1) on top.
 *
 * Without a database (Vercel, or `next build` for Vercel) this returns the
 * defaults and pages stay static. The Cloudflare build sets LF_RUNTIME so
 * these pages render per request and price changes show immediately.
 */

export interface Catalog {
  products: Product[];
  treatments: Treatment[];
  pillars: Pillar[];
  priceGroups: PriceGroup[];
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

function build(products: ProductSetting[], services: ServiceSetting[], prices: PriceSetting[]): Catalog {
  const p = new Map(products.map((r) => [r.slug, r]));
  const s = new Map(services.map((r) => [r.slug, r]));
  const l = new Map(prices.map((r) => [r.item_key, r.price]));

  const mergedProducts = PRODUCTS.map((prod): Product => {
    const row = p.get(prod.slug);
    if (!row) return { ...prod, inStock: prod.inStock ?? true };
    return {
      ...prod,
      price: row.price_pesewas === null ? undefined : row.price_pesewas / 100,
      inStock: row.in_stock === 1,
      description: row.description ?? prod.description,
    };
  });

  const treatments = TREATMENTS.map((t): Treatment => {
    const row = s.get(t.slug);
    if (!row) return t;
    return { ...t, priceGuide: row.price_guide ?? t.priceGuide, depositAmount: row.deposit_ghs ?? t.depositAmount };
  });

  const pillars = PILLARS.map((pl): Pillar => ({ ...pl, treatments: treatments.filter((t) => t.category === pl.id) }));

  const priceGroups = PRICE_GROUPS.map((g): PriceGroup => ({
    ...g,
    items: g.items.map((item) => {
      const key = priceItemKey(g.id, item.name);
      return { ...item, key, price: l.get(key) ?? item.price };
    }),
  }));

  return { products: mergedProducts, treatments, pillars, priceGroups };
}

export const DEFAULT_CATALOG: Catalog = build([], [], []);

async function loadCatalog(): Promise<Catalog> {
  if (process.env.LF_RUNTIME === "cloudflare") await connection();
  const db = getDb();
  if (!db) return DEFAULT_CATALOG;
  try {
    const [products, services, prices] = await db.batch([
      db.prepare("SELECT slug, price_pesewas, in_stock, description FROM product_settings"),
      db.prepare("SELECT slug, price_guide, deposit_ghs FROM service_settings"),
      db.prepare("SELECT item_key, price FROM price_list_settings"),
    ]);
    return build(
      products.results as unknown as ProductSetting[],
      services.results as unknown as ServiceSetting[],
      prices.results as unknown as PriceSetting[],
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
