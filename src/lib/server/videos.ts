import { cache } from "react";
import { mediaUrl } from "@/lib/image-slots";
import { CONSULTATION_SPOT, GALLERY_SPOT, PRIVATE_VIDEO_KEY } from "@/lib/video-spots";
import { getDb } from "./db";

/**
 * Videos uploaded from the Studio Desk (migration 0013). Files live in R2
 * under vid/, posters under img/vposter-. Readers return nothing when the
 * database or table is missing, so the site falls back to its own videos.
 */

export interface SiteVideo {
  id: number;
  key: string;
  /** Private consultation video: only reachable through a client's private link (or the Studio Desk). */
  isPrivate: boolean;
  /** Public address; for a private video, the Studio Desk preview address. */
  src: string;
  posterKey: string | null;
  poster: string | null;
  title: string;
  spot: string | null;
  categoryId: number | null;
  size: number | null;
  width: number | null;
  height: number | null;
  createdAt: string;
}

interface VideoRow {
  id: number;
  r2_key: string;
  poster_key: string | null;
  title: string | null;
  spot: string | null;
  category_id: number | null;
  size: number | null;
  width: number | null;
  height: number | null;
  created_at: string;
}

function toVideo(r: VideoRow): SiteVideo {
  const isPrivate = PRIVATE_VIDEO_KEY.test(r.r2_key);
  return {
    id: r.id,
    key: r.r2_key,
    isPrivate,
    src: isPrivate ? `/admin/media/private/${r.id}` : mediaUrl(r.r2_key),
    posterKey: r.poster_key,
    poster: r.poster_key ? (isPrivate ? `/admin/media/private/${r.id}?poster=1` : mediaUrl(r.poster_key)) : null,
    title: r.title ?? "",
    spot: r.spot,
    categoryId: r.category_id,
    size: r.size,
    width: r.width,
    height: r.height,
    createdAt: r.created_at,
  };
}

/** Every uploaded video, newest first. */
export const getVideos = cache(async (): Promise<SiteVideo[]> => {
  const db = getDb();
  if (!db) return [];
  try {
    const { results } = await db.prepare("SELECT * FROM site_videos ORDER BY created_at DESC, id DESC").all<VideoRow>();
    return results.map(toVideo);
  } catch {
    return [];
  }
});

/** The video chosen for one spot (home-feature, service:<slug>, …), if any. */
export async function spotVideo(spot: string): Promise<SiteVideo | undefined> {
  return (await getVideos()).find((v) => v.spot === spot && !v.isPrivate);
}

/** Private videos shown to online consultation clients, oldest first (a natural order to watch). */
export async function consultationVideos(): Promise<SiteVideo[]> {
  return (await getVideos()).filter((v) => v.spot === CONSULTATION_SPOT).reverse();
}

/** Videos on the Our Work page. */
export async function galleryVideos(): Promise<SiteVideo[]> {
  return (await getVideos()).filter((v) => v.spot === GALLERY_SPOT && !v.isPrivate);
}
