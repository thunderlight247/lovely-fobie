import { GALLERY_SPOT, SERVICE_SPOT_PREFIX, VIDEO_SPOTS } from "@/lib/video-spots";
import { getCatalog } from "./catalog";

/** Shared checks for the Studio Desk video upload route and actions. */

export type SpotChoice = { spot: string | null; categoryId: number | null; where: string };

/** Checks a spot picked in the Studio Desk ("" means not shown yet). */
export async function checkSpot(db: D1Database, rawSpot: string, rawCategory: string): Promise<SpotChoice | { error: string }> {
  if (!rawSpot) return { spot: null, categoryId: null, where: "not shown yet" };
  const fixed = VIDEO_SPOTS.find((s) => s.id === rawSpot);
  if (fixed) return { spot: fixed.id, categoryId: null, where: fixed.label };
  if (rawSpot === GALLERY_SPOT) {
    if (!rawCategory) return { spot: GALLERY_SPOT, categoryId: null, where: "Our Work page" };
    const row = await db
      .prepare("SELECT id, name FROM gallery_categories WHERE id = ?")
      .bind(Number(rawCategory))
      .first<{ id: number; name: string }>();
    if (!row) return { error: "That category no longer exists. Please refresh the page." };
    return { spot: GALLERY_SPOT, categoryId: row.id, where: `Our Work page (${row.name})` };
  }
  if (rawSpot.startsWith(SERVICE_SPOT_PREFIX)) {
    const slug = rawSpot.slice(SERVICE_SPOT_PREFIX.length);
    const service = (await getCatalog()).allTreatments.find((t) => t.slug === slug);
    if (!service) return { error: "That service no longer exists. Please refresh the page." };
    return { spot: rawSpot, categoryId: null, where: `${service.name} service page` };
  }
  return { error: "Please choose where the video shows." };
}

/** One video per spot, except the Our Work page: frees the spot for a new video. */
export function freeSpot(db: D1Database, spot: string | null, keepId: number) {
  if (!spot || spot === GALLERY_SPOT) return null;
  return db.prepare("UPDATE site_videos SET spot = NULL WHERE spot = ? AND id != ?").bind(spot, keepId);
}

/** True when no saved row still points at this R2 key. */
export async function keyUnused(db: D1Database, key: string): Promise<boolean> {
  const checks = [
    "SELECT 1 FROM site_videos WHERE r2_key = ?1 OR poster_key = ?1 LIMIT 1",
    "SELECT 1 FROM library_photos WHERE r2_key = ?1 LIMIT 1",
    "SELECT 1 FROM image_settings WHERE r2_key = ?1 LIMIT 1",
  ];
  for (const sql of checks) {
    try {
      if (await db.prepare(sql).bind(key).first()) return false;
    } catch {
      /* table not there yet */
    }
  }
  return true;
}
