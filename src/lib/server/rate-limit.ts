import { headers } from "next/headers";
import { sha256Hex } from "./crypto";

/**
 * Simple fixed-window rate limits stored in D1 (rate_limits table).
 * Returns true when `key` already used `max` requests in the window; otherwise
 * records this request and returns false.
 */
export async function overLimit(db: D1Database, key: string, max: number, windowMs: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMs).toISOString();
  const row = await db.prepare("SELECT COUNT(*) AS n FROM rate_limits WHERE key = ? AND at > ?").bind(key, since).first<{ n: number }>();
  if ((row?.n ?? 0) >= max) return true;
  await db.prepare("INSERT INTO rate_limits (key, at) VALUES (?, ?)").bind(key, new Date().toISOString()).run();
  // Housekeeping: drop rows older than a day now and then.
  if (Math.random() < 0.02) {
    await db.prepare("DELETE FROM rate_limits WHERE at < ?").bind(new Date(Date.now() - 86_400_000).toISOString()).run();
  }
  return false;
}

/** A privacy-preserving key for the visitor's network (hashed IP), from inside server actions. */
export async function visitorKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("cf-connecting-ip") || h.get("x-real-ip") || "unknown";
  return (await sha256Hex(`visitor|${ip}`)).slice(0, 32);
}
