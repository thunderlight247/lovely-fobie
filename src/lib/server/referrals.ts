/**
 * Referral stars: a client earns one star for each different friend who names
 * them (by phone) when booking and then completes a visit. Every 10 stars earn
 * a free Aphogee Protein treatment, which staff mark as given in the Studio Desk.
 */
import { clientKey } from "./studio-records";

export const STARS_FOR_REWARD = 10;
export const REWARD_NAME = "Free Aphogee Protein treatment";

const DIGITS = (col: string) => `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${col}, ' ', ''), '-', ''), '+', ''), '(', ''), ')', '')`;

export interface ReferralSummary {
  stars: number; // all stars earned
  used: number; // stars spent on rewards
  available: number;
  rewardsDue: number;
  friends: { name: string; date: string | null }[];
  /** As the referred clients typed it (for referrers with no bookings of their own) */
  referrerName: string | null;
  referrerPhone: string | null;
}

export async function referralSummary(db: D1Database, key: string): Promise<ReferralSummary> {
  const empty = { stars: 0, used: 0, available: 0, rewardsDue: 0, friends: [], referrerName: null, referrerPhone: null };
  if (!/^\d{9}$/.test(key)) return empty;
  // Completed bookings that named this phone as referrer, one star per different friend.
  const { results } = await db
    .prepare(
      `SELECT client_name, phone, preferred_date, referrer_name, referrer_phone FROM bookings
       WHERE status = 'completed' AND referrer_phone IS NOT NULL AND ${DIGITS("referrer_phone")} LIKE ?
       ORDER BY preferred_date`,
    )
    .bind(`%${key}`)
    .all<{ client_name: string; phone: string; preferred_date: string | null; referrer_name: string | null; referrer_phone: string | null }>();
  const seen = new Set<string>();
  const friends: ReferralSummary["friends"] = [];
  for (const r of results) {
    const k = clientKey(r.phone);
    if (k === key || seen.has(k)) continue; // no self-referrals, one star per friend
    seen.add(k);
    friends.push({ name: r.client_name, date: r.preferred_date });
  }
  const used = (await db.prepare("SELECT COALESCE(SUM(stars_used), 0) AS n FROM referral_rewards WHERE client_key = ?").bind(key).first<{ n: number }>())?.n ?? 0;
  const available = friends.length - used;
  const last = results[results.length - 1];
  return {
    stars: friends.length,
    used,
    available,
    rewardsDue: Math.floor(Math.max(0, available) / STARS_FOR_REWARD),
    friends,
    referrerName: last?.referrer_name ?? null,
    referrerPhone: last?.referrer_phone ?? null,
  };
}
