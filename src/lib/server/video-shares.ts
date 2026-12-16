/**
 * Private consultation videos sent to one client (migration 0013). The
 * Studio Desk ticks videos on a booking and gets a personal link
 * (/watch/<token>) that works for 30 days or until it is turned off.
 * Only a hash of the token is stored.
 */
import { nowIso } from "./db";
import { randomToken, sha256Hex } from "./crypto";

export const SHARE_DAYS = 30;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{30,60}$/;

export interface VideoShare {
  id: number;
  booking_id: number | null;
  client_name: string;
  phone: string | null;
  videoIds: number[];
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
  last_opened_at: string | null;
  open_count: number;
}

type ShareRow = Omit<VideoShare, "videoIds"> & { video_ids: string };

function toShare(r: ShareRow): VideoShare {
  let ids: number[] = [];
  try {
    ids = (JSON.parse(r.video_ids) as unknown[]).map(Number).filter((n) => Number.isInteger(n) && n > 0);
  } catch {
    ids = [];
  }
  const { video_ids: _ignored, ...rest } = r;
  return { ...rest, videoIds: ids };
}

export async function createVideoShare(
  db: D1Database,
  input: { bookingId: number | null; clientName: string; phone: string | null; videoIds: number[]; staffId: number },
): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SHARE_DAYS * 86400_000).toISOString();
  await db
    .prepare(
      `INSERT INTO video_shares (token_hash, booking_id, client_name, phone, video_ids, created_at, created_by, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(await sha256Hex(token), input.bookingId, input.clientName, input.phone, JSON.stringify(input.videoIds), nowIso(), input.staffId, expiresAt)
    .run();
  return { token, expiresAt };
}

/** The share for a token, or null (unknown, malformed, turned off or expired). */
export async function findVideoShare(db: D1Database, token: string): Promise<VideoShare | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  try {
    const row = await db
      .prepare("SELECT * FROM video_shares WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ?")
      .bind(await sha256Hex(token), nowIso())
      .first<ShareRow>();
    return row ? toShare(row) : null;
  } catch {
    return null;
  }
}

export async function recordShareOpen(db: D1Database, id: number): Promise<void> {
  await db.prepare("UPDATE video_shares SET open_count = open_count + 1, last_opened_at = ? WHERE id = ?").bind(nowIso(), id).run();
}

export async function listVideoShares(db: D1Database, bookingId: number): Promise<VideoShare[]> {
  try {
    const { results } = await db.prepare("SELECT * FROM video_shares WHERE booking_id = ? ORDER BY created_at DESC").bind(bookingId).all<ShareRow>();
    return results.map(toShare);
  } catch {
    return [];
  }
}

export async function revokeVideoShare(db: D1Database, id: number): Promise<void> {
  await db.prepare("UPDATE video_shares SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").bind(nowIso(), id).run();
}
