/**
 * Private access to the hair care guides. The studio sends a personal link
 * (/guides/access/<token>) after an online consultation; only a hash of the
 * token is stored, and links can be revoked.
 */
import { nowIso } from "./db";
import { randomToken, sha256Hex } from "./crypto";

export interface GuideGrant {
  id: number;
  client_name: string;
  phone: string | null;
  booking_id: number | null;
  created_at: string;
  created_by: number | null;
  revoked_at: string | null;
  last_opened_at: string | null;
  open_count: number;
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{30,60}$/;

/** R2 key of a guide's PDF. */
export function guideKey(slug: string): string {
  return `guides/${slug}.pdf`;
}

export async function createGuideGrant(
  db: D1Database,
  input: { clientName: string; phone?: string | null; bookingId?: number | null; staffId: number },
): Promise<string> {
  const token = randomToken(32);
  await db
    .prepare(
      "INSERT INTO guide_access (token_hash, client_name, phone, booking_id, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(await sha256Hex(token), input.clientName, input.phone || null, input.bookingId ?? null, nowIso(), input.staffId)
    .run();
  return token;
}

/** The active grant for a token, or null (unknown, malformed or revoked). */
export async function findGuideGrant(db: D1Database, token: string): Promise<GuideGrant | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  return db
    .prepare("SELECT * FROM guide_access WHERE token_hash = ? AND revoked_at IS NULL")
    .bind(await sha256Hex(token))
    .first<GuideGrant>();
}

export async function recordGuideOpen(db: D1Database, id: number): Promise<void> {
  await db.prepare("UPDATE guide_access SET open_count = open_count + 1, last_opened_at = ? WHERE id = ?").bind(nowIso(), id).run();
}

export async function listGuideGrants(db: D1Database, bookingId?: number): Promise<GuideGrant[]> {
  const sql = bookingId
    ? "SELECT * FROM guide_access WHERE booking_id = ? ORDER BY created_at DESC"
    : "SELECT * FROM guide_access ORDER BY created_at DESC LIMIT 200";
  const stmt = bookingId ? db.prepare(sql).bind(bookingId) : db.prepare(sql);
  const { results } = await stmt.all<GuideGrant>();
  return results;
}

export async function revokeGuideGrant(db: D1Database, id: number): Promise<void> {
  await db.prepare("UPDATE guide_access SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").bind(nowIso(), id).run();
}
