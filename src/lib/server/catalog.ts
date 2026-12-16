import { cache } from "react";
import { connection } from "next/server";
import { CUSTOM_PRODUCT_PHOTOS, PRODUCTS, type Product } from "@/lib/products";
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
import { getProductPhotos } from "./photo-library";
import { depositFor } from "@/lib/deposits";
import { DEFAULT_SETTINGS, SETTING_KEYS, type SiteSettings } from "@/lib/site-settings";
import type { ImageSlot } from "@/lib/image-slots";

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
  /** What the website shows (hidden items removed) */
  products: Product[];
  treatments: Treatment[];
  /** Everything, including hidden and dashboard-added items (for the Studio Desk) */
  allProducts: Product[];
  allTreatments: Treatment[];
  settings: SiteSettings;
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
  name: string | null;
  featured: number | null;
  hidden: number;
  is_custom: number;
  created_at: string | null;
}
interface ServiceSetting {
  slug: string;
  price_guide: string | null;
  deposit_ghs: number | null;
  name: string | null;
  short_note: string | null;
  description: string | null;
  duration: string | null;
  benefits: string | null;
  steps: string | null;
  suitable_for: string | null;
  hidden: number;
  is_custom: number;
  category: string | null;
  created_at: string | null;
  base_price_ghs: number | null;
}
interface SettingRow {
  key: string;
  value: string;
}

/** Photo shown for dashboard-added products and services until one is uploaded. */
export const PLACEHOLDER_IMAGE = "/images/lf/logo-mark.png";

function jsonList(value: string | null): string[] | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : null;
  } catch {
    return null;
  }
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

function build(
  products: ProductSetting[],
  services: ServiceSetting[],
  prices: PriceSetting[],
  imageRows: ImageSetting[],
  settingRows: SettingRow[] = [],
): Catalog {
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

  const photo = (slotId: string, fallback: string) => {
    const row = uploaded.get(slotId);
    return row ? mediaUrl(row.r2_key) : (images[slotId]?.src ?? fallback);
  };

  const applyProduct = (prod: Product, row: ProductSetting | undefined): Product => {
    const image = photo(productSlotId(prod.slug), prod.image);
    if (!row) return { ...prod, image, inStock: prod.inStock ?? true };
    return {
      ...prod,
      image,
      name: row.name ?? prod.name,
      description: row.description ?? prod.description,
      price: row.price_pesewas === null ? undefined : row.price_pesewas / 100,
      inStock: row.in_stock === 1,
      featured: row.featured === null ? prod.featured : row.featured === 1,
      hidden: row.hidden === 1,
    };
  };
  const customProducts = products
    .filter((r) => r.is_custom === 1 && r.name)
    .sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""))
    .map((r) => applyProduct({ slug: r.slug, name: r.name!, description: r.description ?? "", image: CUSTOM_PRODUCT_PHOTOS[r.slug] ?? PLACEHOLDER_IMAGE, custom: true }, r));
  const allProducts = [...PRODUCTS.map((prod) => applyProduct(prod, p.get(prod.slug))), ...customProducts];
  const mergedProducts = allProducts.filter((x) => !x.hidden);

  const pillarTitle = (id: string) => PILLARS.find((pl) => pl.id === id)?.title ?? "";
  const applyService = (t: Treatment, row: ServiceSetting | undefined): Treatment => {
    const image = photo(serviceSlotId(t.slug), t.image);
    if (!row) return { ...t, image };
    return {
      ...t,
      image,
      name: row.name ?? t.name,
      shortNote: row.short_note ?? t.shortNote,
      description: row.description ?? t.description,
      duration: row.duration ?? t.duration,
      benefits: jsonList(row.benefits) ?? t.benefits,
      steps: jsonList(row.steps) ?? t.steps,
      suitableFor: row.suitable_for ?? t.suitableFor,
      priceGuide: row.price_guide ?? t.priceGuide,
      depositAmount: row.deposit_ghs ?? t.depositAmount,
      basePrice: row.base_price_ghs ?? undefined,
      hidden: row.hidden === 1,
    };
  };
  // Website bookings are secured with 50% of the price (see deposits.ts).
  const withDeposit = (t: Treatment): Treatment => ({ ...t, depositAmount: depositFor(t) });
  const customServices = services
    .filter((r) => r.is_custom === 1 && r.name && PILLARS.some((pl) => pl.id === r.category))
    .sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""))
    .map((r) =>
      applyService(
        {
          slug: r.slug,
          name: r.name!,
          category: r.category as PillarId,
          categoryTitle: pillarTitle(r.category!),
          duration: "",
          shortNote: "",
          description: "",
          benefits: [],
          steps: [],
          suitableFor: "",
          image: PLACEHOLDER_IMAGE,
          priceGuide: "",
          depositAmount: 50,
          custom: true,
        },
        r,
      ),
    );
  const allTreatments = [...TREATMENTS.map((t) => applyService(t, s.get(t.slug))), ...customServices].map(withDeposit);
  const treatments = allTreatments.filter((t) => !t.hidden);

  // Photo entries for dashboard-added items (the static slot list cannot know them).
  for (const item of [...customProducts.map((x) => ({ id: productSlotId(x.slug), name: x.name, src: x.image })), ...customServices.map((x) => ({ id: serviceSlotId(x.slug), name: x.name, src: PLACEHOLDER_IMAGE }))]) {
    const row = uploaded.get(item.id);
    images[item.id] = row
      ? { src: mediaUrl(row.r2_key), alt: row.alt ?? item.name, custom: true, width: row.width ?? undefined, height: row.height ?? undefined }
      : { src: item.src, alt: item.name, custom: false };
  }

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

  const stored = new Map(settingRows.map((r) => [r.key, r.value]));
  const read = <T,>(key: string, fallback: T): T => {
    const raw = stored.get(key);
    if (!raw) return fallback;
    try {
      const value = JSON.parse(raw) as T;
      return typeof fallback === "object" && !Array.isArray(fallback) && value && typeof value === "object"
        ? { ...fallback, ...value }
        : (value ?? fallback);
    } catch {
      return fallback;
    }
  };
  const settings: SiteSettings = {
    announcement: read("announcement", DEFAULT_SETTINGS.announcement),
    contact: read("contact", DEFAULT_SETTINGS.contact),
    hours: read("hours", DEFAULT_SETTINGS.hours),
    policies: read("policies", DEFAULT_SETTINGS.policies),
  };
  void SETTING_KEYS;

  const guideText = read<Record<string, { title?: string; blurb?: string; inside?: string[] }>>("guides", {});
  const ebooks = EBOOKS.map((b): Ebook => {
    const t = guideText[b.slug] ?? {};
    return {
      ...b,
      title: t.title || b.title,
      blurb: t.blurb || b.blurb,
      inside: t.inside?.length ? t.inside : b.inside,
      cover: images[ebookSlotId(b.slug)]?.src ?? b.cover,
    };
  });

  return { products: mergedProducts, treatments, allProducts, allTreatments, settings, pillars, priceGroups, bridal, ebooks, images };
}

export const DEFAULT_CATALOG: Catalog = build([], [], [], [], []);

async function loadCatalog(): Promise<Catalog> {
  if (process.env.LF_RUNTIME === "cloudflare") await connection();
  const db = getDb();
  if (!db) return DEFAULT_CATALOG;
  try {
    const [products, services, prices, imageRows, settingRows] = await db.batch([
      db.prepare("SELECT * FROM product_settings"),
      db.prepare("SELECT * FROM service_settings"),
      db.prepare("SELECT item_key, price FROM price_list_settings"),
      db.prepare("SELECT slot, r2_key, alt, width, height FROM image_settings"),
      db.prepare("SELECT key, value FROM site_settings"),
    ]);
    const catalog = build(
      products.results as unknown as ProductSetting[],
      services.results as unknown as ServiceSetting[],
      prices.results as unknown as PriceSetting[],
      imageRows.results as unknown as ImageSetting[],
      settingRows.results as unknown as SettingRow[],
    );
    // Extra product photos (loaded on their own so a missing table never hides the shop).
    const extra = await getProductPhotos();
    if (extra.size) {
      const withPhotos = (prod: Product): Product => {
        const list = extra.get(prod.slug);
        return list?.length ? { ...prod, morePhotos: list.map((x) => ({ src: x.src, alt: x.alt || prod.name })) } : prod;
      };
      catalog.products = catalog.products.map(withPhotos);
      catalog.allProducts = catalog.allProducts.map(withPhotos);
    }
    return catalog;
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

/** Every photo slot, including dashboard-added products and services. */
export async function allPhotoSlots(): Promise<ImageSlot[]> {
  const { allProducts, allTreatments } = await getCatalog();
  const custom: ImageSlot[] = [
    ...allProducts
      .filter((p) => p.custom)
      .map((p) => ({ id: productSlotId(p.slug), group: "Products", label: p.name, src: CUSTOM_PRODUCT_PHOTOS[p.slug] ?? PLACEHOLDER_IMAGE, alt: p.name, hint: "Square photo of the product on a plain background works best." })),
    ...allTreatments
      .filter((t) => t.custom)
      .map((t) => ({ id: serviceSlotId(t.slug), group: "Services", label: t.name, src: PLACEHOLDER_IMAGE, alt: t.name, hint: "Portrait (tall) photo." })),
  ];
  return [...allImageSlots(), ...custom];
}

export async function findPhotoSlot(id: string): Promise<ImageSlot | undefined> {
  return (await allPhotoSlots()).find((s) => s.id === id);
}
