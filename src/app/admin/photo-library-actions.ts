"use server";

import { revalidatePath } from "next/cache";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { FormState } from "./actions";
import { requireStaff } from "@/lib/server/auth";
import { getDb, nowIso } from "@/lib/server/db";
import { cleanText } from "@/lib/server/records";
import { logActivity } from "@/lib/server/studio-records";

/** Gallery categories and library photos (migration 0012), owner only. */

function requireDb(): D1Database {
  const db = getDb();
  if (!db) throw new Error("The dashboard database is not connected.");
  return db;
}

function refresh() {
  revalidatePath("/", "layout");
}

function id(form: FormData, key: string): number {
  const n = Number(cleanText(form.get(key), 12));
  return Number.isInteger(n) && n > 0 ? n : 0;
}

export async function addGalleryCategoryAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const name = cleanText(form.get("name"), 40);
  if (!name) return { error: "Please type a name for the category." };
  const same = await db.prepare("SELECT 1 FROM gallery_categories WHERE lower(name) = lower(?)").bind(name).first();
  if (same) return { error: `There is already a category called “${name}”.` };
  const last = await db.prepare("SELECT COALESCE(MAX(sort), 0) AS n FROM gallery_categories").first<{ n: number }>();
  await db.prepare("INSERT INTO gallery_categories (name, sort, created_at) VALUES (?, ?, ?)").bind(name, (last?.n ?? 0) + 1, nowIso()).run();
  await logActivity(db, staff.id, "photo", `New gallery category: ${name}`, "/admin/gallery");
  refresh();
  return { message: `Added “${name}”.` };
}

export async function renameGalleryCategoryAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const catId = id(form, "id");
  const name = cleanText(form.get("name"), 40);
  if (!catId) return { error: "Unknown category." };
  if (!name) return { error: "Please type a name for the category." };
  const same = await db.prepare("SELECT 1 FROM gallery_categories WHERE lower(name) = lower(?) AND id <> ?").bind(name, catId).first();
  if (same) return { error: `There is already a category called “${name}”.` };
  await db.prepare("UPDATE gallery_categories SET name = ? WHERE id = ?").bind(name, catId).run();
  await logActivity(db, staff.id, "photo", `Renamed a gallery category to ${name}`, "/admin/gallery");
  refresh();
  return { message: "Saved." };
}

/** Deletes a category; its photos stay in the gallery with no category. */
export async function deleteGalleryCategoryAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const catId = id(form, "id");
  if (!catId) return;
  const row = await db.prepare("SELECT name FROM gallery_categories WHERE id = ?").bind(catId).first<{ name: string }>();
  if (!row) return;
  try {
    // Videos on the Our Work page can use categories too (migration 0013).
    await db.prepare("UPDATE site_videos SET category_id = NULL WHERE category_id = ?").bind(catId).run();
  } catch {
    /* table not there yet */
  }
  await db.batch([
    db.prepare("UPDATE library_photos SET category_id = NULL WHERE category_id = ?").bind(catId),
    db.prepare("DELETE FROM gallery_categories WHERE id = ?").bind(catId),
  ]);
  await logActivity(db, staff.id, "photo", `Deleted the gallery category ${row.name}`, "/admin/gallery");
  refresh();
}

/** Moves a gallery photo to another category and/or changes its description. */
export async function updateGalleryPhotoAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("owner");
  const db = requireDb();
  const photoId = id(form, "id");
  if (!photoId) return { error: "Unknown photo." };
  const catId = id(form, "category");
  if (catId) {
    const exists = await db.prepare("SELECT 1 FROM gallery_categories WHERE id = ?").bind(catId).first();
    if (!exists) return { error: "That category no longer exists. Please refresh the page." };
  }
  await db
    .prepare("UPDATE library_photos SET category_id = ?, alt = ? WHERE id = ? AND kind = 'gallery'")
    .bind(catId || null, cleanText(form.get("alt"), 200) || null, photoId)
    .run();
  refresh();
  return { message: "Saved." };
}

/** Deletes a gallery or extra product photo, and its file once nothing else uses it. */
export async function deleteLibraryPhotoAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const photoId = id(form, "id");
  if (!photoId) return;
  const row = await db
    .prepare("SELECT kind, product, r2_key FROM library_photos WHERE id = ?")
    .bind(photoId)
    .first<{ kind: string; product: string | null; r2_key: string }>();
  if (!row) return;
  await db.prepare("DELETE FROM library_photos WHERE id = ?").bind(photoId).run();
  const [a, b] = await db.batch([
    db.prepare("SELECT 1 FROM library_photos WHERE r2_key = ? LIMIT 1").bind(row.r2_key),
    db.prepare("SELECT 1 FROM image_settings WHERE r2_key = ? LIMIT 1").bind(row.r2_key),
  ]);
  if (!a.results.length && !b.results.length) {
    try {
      await getCloudflareContext().env.MEDIA?.delete(row.r2_key);
    } catch {
      // The database no longer points at it; a leftover file is harmless.
    }
  }
  const where = row.kind === "product" && row.product ? `/admin/catalog/products/${row.product}` : "/admin/gallery";
  await logActivity(db, staff.id, "photo", row.kind === "product" ? `Deleted an extra photo of ${row.product}` : "Deleted a gallery photo", where);
  refresh();
}
