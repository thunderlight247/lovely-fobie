/**
 * Records the Studio Desk keeps beyond bookings and online payments:
 * an activity log, money received in the studio, and a client list built
 * from bookings (grouped by phone number).
 */
import { intlDigits } from "@/lib/site-settings";
import { nowIso } from "./db";
import type { BookingRow } from "./records";

// ---------- Activity log ----------

export type ActivityArea = "booking" | "payment" | "product" | "service" | "price" | "photo" | "content" | "guide" | "team";

export const ACTIVITY_AREA_LABELS: Record<ActivityArea, string> = {
  booking: "Bookings",
  payment: "Payments",
  product: "Products",
  service: "Services",
  price: "Price list",
  photo: "Photos",
  content: "Site content",
  guide: "Guides",
  team: "Team",
};

/** Never throws: a logging hiccup must not undo the change it describes. */
export async function logActivity(db: D1Database, staffId: number | null, area: ActivityArea, summary: string, href?: string): Promise<void> {
  try {
    await db
      .prepare("INSERT INTO activity_log (staff_id, area, summary, target_href, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(staffId, area, summary.slice(0, 300), href ?? null, nowIso())
      .run();
  } catch (error) {
    console.error("Could not write the activity log.", error);
  }
}

export interface ActivityRow {
  id: number;
  staff_name: string | null;
  area: ActivityArea;
  summary: string;
  target_href: string | null;
  created_at: string;
}

export async function listActivity(db: D1Database, opts: { area?: string; limit?: number } = {}): Promise<ActivityRow[]> {
  const where = opts.area ? "WHERE a.area = ?" : "";
  const stmt = db.prepare(
    `SELECT a.id, s.name AS staff_name, a.area, a.summary, a.target_href, a.created_at
     FROM activity_log a LEFT JOIN staff s ON s.id = a.staff_id ${where}
     ORDER BY a.created_at DESC LIMIT ?`,
  );
  const { results } = await (opts.area ? stmt.bind(opts.area, opts.limit ?? 200) : stmt.bind(opts.limit ?? 200)).all<ActivityRow>();
  return results;
}

// ---------- Money received in the studio ----------

export const STUDIO_METHODS = ["cash", "momo", "card", "other"] as const;
export type StudioMethod = (typeof STUDIO_METHODS)[number];
export const STUDIO_METHOD_LABELS: Record<StudioMethod, string> = {
  cash: "Cash",
  momo: "Mobile Money",
  card: "Card",
  other: "Other",
};

export interface StudioPaymentRow {
  id: number;
  booking_id: number | null;
  client_name: string;
  phone: string | null;
  amount_pesewas: number;
  method: StudioMethod;
  note: string | null;
  received_at: string;
  recorded_by: number | null;
  recorded_by_name?: string | null;
  created_at: string;
}

export async function addStudioPayment(
  db: D1Database,
  p: { bookingId: number | null; clientName: string; phone: string | null; amountPesewas: number; method: StudioMethod; note: string; receivedAt: string; staffId: number },
): Promise<number> {
  const row = await db
    .prepare(
      `INSERT INTO studio_payments (booking_id, client_name, phone, amount_pesewas, method, note, received_at, recorded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
    .bind(p.bookingId, p.clientName, p.phone, p.amountPesewas, p.method, p.note || null, p.receivedAt, p.staffId, nowIso())
    .first<{ id: number }>();
  return row?.id ?? 0;
}

const STUDIO_SELECT = `SELECT sp.*, s.name AS recorded_by_name FROM studio_payments sp LEFT JOIN staff s ON s.id = sp.recorded_by`;

export async function studioPaymentsForBooking(db: D1Database, bookingId: number): Promise<StudioPaymentRow[]> {
  const { results } = await db.prepare(`${STUDIO_SELECT} WHERE sp.booking_id = ? ORDER BY sp.received_at DESC`).bind(bookingId).all<StudioPaymentRow>();
  return results;
}

export async function listStudioPayments(db: D1Database, limit = 200): Promise<StudioPaymentRow[]> {
  const { results } = await db.prepare(`${STUDIO_SELECT} ORDER BY sp.received_at DESC LIMIT ?`).bind(limit).all<StudioPaymentRow>();
  return results;
}

export async function studioTotalSince(db: D1Database, sinceIso: string): Promise<{ total: number; count: number }> {
  const row = await db
    .prepare("SELECT COALESCE(SUM(amount_pesewas), 0) AS total, COUNT(*) AS count FROM studio_payments WHERE received_at >= ?")
    .bind(sinceIso)
    .first<{ total: number; count: number }>();
  return { total: row?.total ?? 0, count: row?.count ?? 0 };
}

// ---------- Clients (built from bookings) ----------

/** SQL expression: a phone column reduced to digits (handles spaces, dashes, +). */
const DIGITS = (col: string) => `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${col}, ' ', ''), '-', ''), '+', ''), '(', ''), ')', '')`;

/** The last 9 digits identify a Ghana number whether written 024… or +233 24…. */
export function clientKey(phone: string): string {
  return intlDigits(phone).slice(-9);
}

export interface ClientSummary {
  key: string;
  name: string;
  phone: string;
  bookings: number;
  completed: number;
  noShows: number;
  lastVisit: string | null;
  nextVisit: string | null;
  firstSeen: string;
  paid: number;
}

export async function listClients(db: D1Database, q = ""): Promise<ClientSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT id, client_name, phone, status, preferred_date, created_at,
         (SELECT COALESCE(SUM(p.paid_pesewas), 0) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid')
         + (SELECT COALESCE(SUM(sp.amount_pesewas), 0) FROM studio_payments sp WHERE sp.booking_id = b.id) AS paid
       FROM bookings b WHERE phone != '' ORDER BY created_at DESC LIMIT 3000`,
    )
    .all<{ id: number; client_name: string; phone: string; status: string; preferred_date: string | null; created_at: string; paid: number }>();

  const today = new Date().toISOString().slice(0, 10);
  const map = new Map<string, ClientSummary>();
  for (const b of results) {
    const key = clientKey(b.phone);
    if (key.length < 9) continue;
    const c =
      map.get(key) ??
      ({ key, name: b.client_name, phone: b.phone, bookings: 0, completed: 0, noShows: 0, lastVisit: null, nextVisit: null, firstSeen: b.created_at, paid: 0 } as ClientSummary);
    c.bookings += 1;
    c.paid += b.paid;
    if (b.status === "completed") {
      c.completed += 1;
      if (b.preferred_date && (!c.lastVisit || b.preferred_date > c.lastVisit)) c.lastVisit = b.preferred_date;
    }
    if (b.status === "no_show") c.noShows += 1;
    if ((b.status === "confirmed" || b.status === "new") && b.preferred_date && b.preferred_date >= today && (!c.nextVisit || b.preferred_date < c.nextVisit)) {
      c.nextVisit = b.preferred_date;
    }
    if (b.created_at < c.firstSeen) c.firstSeen = b.created_at;
    map.set(key, c);
  }
  let clients = [...map.values()];
  const needle = q.trim().toLowerCase();
  if (needle) {
    const digits = needle.replace(/\D/g, "");
    clients = clients.filter((c) => c.name.toLowerCase().includes(needle) || (digits.length >= 3 && intlDigits(c.phone).includes(digits)));
  }
  return clients.sort((a, b) => (b.lastVisit ?? b.firstSeen).localeCompare(a.lastVisit ?? a.firstSeen));
}

export async function bookingsForClient(db: D1Database, key: string): Promise<BookingRow[]> {
  if (!/^\d{9}$/.test(key)) return [];
  const { results } = await db
    .prepare(
      `SELECT b.*, (SELECT SUM(p.paid_pesewas) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid') AS deposit_paid
       FROM bookings b WHERE ${DIGITS("b.phone")} LIKE ? ORDER BY COALESCE(b.preferred_date, substr(b.created_at, 1, 10)) DESC`,
    )
    .bind(`%${key}`)
    .all<BookingRow>();
  return results;
}

export async function studioPaymentsForClient(db: D1Database, key: string): Promise<StudioPaymentRow[]> {
  if (!/^\d{9}$/.test(key)) return [];
  const { results } = await db.prepare(`${STUDIO_SELECT} WHERE ${DIGITS("sp.phone")} LIKE ? ORDER BY sp.received_at DESC`).bind(`%${key}`).all<StudioPaymentRow>();
  return results;
}

/**
 * Earlier visits on this phone number (paid or completed bookings, any name),
 * for the first-visit bonus. Null when it can't be checked.
 */
export async function earlierVisits(db: D1Database, phone: string, exceptBookingId?: number | null): Promise<number | null> {
  const key = clientKey(phone);
  if (key.length < 9) return null;
  try {
    const row = await db
      .prepare(
        `SELECT COUNT(*) AS n FROM bookings
         WHERE substr(${DIGITS("phone")}, -9) = ? AND status IN ('confirmed', 'completed', 'no_show') AND id != ?`,
      )
      .bind(key, exceptBookingId ?? 0)
      .first<{ n: number }>();
    return row?.n ?? 0;
  } catch {
    return null;
  }
}
