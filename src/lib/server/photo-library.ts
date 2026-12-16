import { cache } from "react";
import { mediaUrl } from "@/lib/image-slots";
import { getDb } from "./db";

/**
 * Photos the owner adds from the Studio Desk beyond the fixed photo spots
 * (migration 0012): the work gallery, sorted into categories, and extra
 * photos for each product. Files live in R2, rows in D1 (library_photos).
 *
 * Every reader returns empty lists when the database or the tables are not
 * there yet, so the public site never breaks over this.
 */

export interface GalleryCategory {
  id: number;
  name: string;
  sort: number;
}

export interface LibraryPhoto {
  id: number;
  kind: "gallery" | "product";
  product: string | null;
  categoryId: number | null;
  key: string;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  createdAt: string;
}

interface PhotoRow {
  id: number;
  kind: "gallery" | "product";
  product: string | null;
  category_id: number | null;
  r2_key: string;
  alt: string | null;
  width: number | null;
  height: number | null;
  created_at: string;
}

function toPhoto(r: PhotoRow): LibraryPhoto {
  return {
    id: r.id,
    kind: r.kind,
    product: r.product,
    categoryId: r.category_id,
    key: r.r2_key,
    src: mediaUrl(r.r2_key),
    alt: r.alt ?? "",
    width: r.width,
    height: r.height,
    createdAt: r.created_at,
  };
}

export const MAX_PRODUCT_PHOTOS = 8;

async function loadGallery(): Promise<{ categories: GalleryCategory[]; photos: LibraryPhoto[] }> {
  const db = getDb();
  if (!db) return { categories: [], photos: [] };
  try {
    const [cats, photos] = await db.batch([
      db.prepare("SELECT id, name, sort FROM gallery_categories ORDER BY sort, id"),
      db.prepare("SELECT * FROM library_photos WHERE kind = 'gallery' ORDER BY created_at DESC, id DESC"),
    ]);
    return {
      categories: cats.results as unknown as GalleryCategory[],
      photos: (photos.results as unknown as PhotoRow[]).map(toPhoto),
    };
  } catch (error) {
    console.error("Could not load the gallery (has migration 0012 run?).", error);
    return { categories: [], photos: [] };
  }
}

/** Gallery categories and photos (newest first). Once per request. */
export const getGallery = cache(loadGallery);

async function loadProductPhotos(): Promise<Map<string, LibraryPhoto[]>> {
  const map = new Map<string, LibraryPhoto[]>();
  const db = getDb();
  if (!db) return map;
  try {
    const { results } = await db.prepare("SELECT * FROM library_photos WHERE kind = 'product' ORDER BY created_at, id").all<PhotoRow>();
    for (const row of results) {
      if (!row.product) continue;
      const list = map.get(row.product) ?? [];
      list.push(toPhoto(row));
      map.set(row.product, list);
    }
  } catch (error) {
    console.error("Could not load extra product photos (has migration 0012 run?).", error);
  }
  return map;
}

/** Extra photos per product slug (oldest first). Once per request. */
export const getProductPhotos = cache(loadProductPhotos);
