import { getDb } from "./db";

export interface ReviewRow {
  id: number;
  author: string;
  rating: number;
  body: string;
  review_date: string | null;
  service: string | null;
  visible: number;
  sort_order: number;
  /** "google" (copied by the owner) or "client" (left on the website after a visit) */
  source: "google" | "client";
  booking_id: number | null;
}

export async function listReviews(db: D1Database, visibleOnly = false): Promise<ReviewRow[]> {
  const where = visibleOnly ? "WHERE visible = 1" : "";
  try {
    const { results } = await db
      .prepare(
        `SELECT id, author, rating, body, review_date, service, visible, sort_order, source, booking_id FROM reviews
         ${where} ORDER BY sort_order ASC, id DESC`,
      )
      .all<ReviewRow>();
    return results;
  } catch {
    // Before migration 0011: every review is a Google one.
    const { results } = await db
      .prepare(`SELECT id, author, rating, body, review_date, service, visible, sort_order, 'google' AS source, NULL AS booking_id FROM reviews ${where} ORDER BY sort_order ASC, id DESC`)
      .all<ReviewRow>();
    return results;
  }
}

/** Reviews for the website (empty when the database is not available, e.g. at build time). */
export async function publishedReviews(limit = 6): Promise<ReviewRow[]> {
  const db = getDb();
  if (!db) return [];
  try {
    return (await listReviews(db, true)).slice(0, limit);
  } catch {
    return [];
  }
}

/** "2026-11" or "2026-11-20" → "November 2026". */
export function reviewMonth(date: string | null): string {
  if (!date || !/^\d{4}-\d{2}/.test(date)) return "";
  const [y, m] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
