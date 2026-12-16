/**
 * Bookings and payments in D1. Every function takes the database explicitly so
 * callers decide what to do when it is missing (see getDb).
 */
import { addOnsDeposit, isAddOn } from "@/lib/add-ons";
import type { BookingStatus, PaymentStatus } from "@/lib/admin-labels";
import { chargeFor } from "@/lib/fees";
import { findProduct, productTotalPesewas } from "@/lib/products";
import { depositFor, peopleFromAnswer } from "@/lib/deposits";
import { discountPesewas } from "@/lib/promo";
import { styleOptions, stylePrice } from "@/lib/styling";
import { getCatalog } from "./catalog";
import type { VerifiedTransaction } from "@/lib/paystack";
import { nowIso } from "./db";
import { sha256Hex } from "./crypto";

export interface BookingInput {
  clientName: string;
  phone: string;
  email?: string;
  serviceSlug?: string | null;
  serviceName: string;
  preferredDate?: string;
  preferredTime?: string;
  hairType?: string;
  hairLength?: string;
  clientNotes?: string;
  source: "whatsapp" | "deposit" | "staff";
  status?: BookingStatus;
  ipHash?: string | null;
  createdBy?: number;
  referrerPhone?: string;
  referrerName?: string;
}

export interface BookingRow {
  id: number;
  client_name: string;
  phone: string;
  email: string | null;
  service_slug: string | null;
  service_name: string;
  preferred_date: string | null;
  preferred_time: string | null;
  hair_type: string | null;
  hair_length: string | null;
  client_notes: string | null;
  source: string;
  status: BookingStatus;
  staff_notes: string | null;
  created_at: string;
  updated_at: string;
  updated_by: number | null;
  postponed_from?: string | null;
  referrer_phone?: string | null;
  referrer_name?: string | null;
  /** joined: total paid deposits in pesewas */
  deposit_paid?: number | null;
}

export interface PaymentRow {
  reference: string;
  kind: "deposit" | "product";
  booking_id: number | null;
  item_slug: string | null;
  item_name: string;
  quantity: number;
  /** Our price */
  amount_pesewas: number;
  /** Price + Paystack fee: what the customer is charged (null on older payments) */
  charge_pesewas: number | null;
  /** Our revenue once paid (the fee excluded); what Paystack reported on a mismatch */
  paid_pesewas: number | null;
  currency: string;
  status: PaymentStatus;
  customer_name: string | null;
  phone: string | null;
  email: string | null;
  channel: string | null;
  test_mode: number;
  fulfilled: number;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function cleanText(value: unknown, max = 200): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

export function cleanDate(value: unknown): string {
  const v = cleanText(value, 10);
  return DATE_PATTERN.test(v) ? v : "";
}

/** Hash of the client IP + a daily salt: enough to rate-limit, useless for tracking. */
export async function ipHash(request: Request): Promise<string | null> {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return null;
  return sha256Hex(`${new Date().toISOString().slice(0, 10)}|${ip}`);
}

/** True when this IP already sent `limit` requests in the last hour. */
export async function tooManyBookings(db: D1Database, hash: string | null, limit = 6): Promise<boolean> {
  if (!hash) return false;
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM bookings WHERE ip_hash = ? AND created_at > ?")
    .bind(hash, since)
    .first<{ n: number }>();
  return (row?.n ?? 0) >= limit;
}

export async function createBooking(db: D1Database, input: BookingInput): Promise<number> {
  const now = nowIso();
  const row = await db
    .prepare(
      `INSERT INTO bookings (client_name, phone, email, service_slug, service_name, preferred_date, preferred_time,
         hair_type, hair_length, client_notes, source, status, ip_hash, created_at, updated_at, updated_by, referrer_phone, referrer_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
    .bind(
      input.clientName,
      input.phone,
      input.email || null,
      input.serviceSlug || null,
      input.serviceName,
      input.preferredDate || null,
      input.preferredTime || null,
      input.hairType || null,
      input.hairLength || null,
      input.clientNotes || null,
      input.source,
      input.status ?? "new",
      input.ipHash ?? null,
      now,
      now,
      input.createdBy ?? null,
      input.referrerPhone || null,
      input.referrerName || null,
    )
    .first<{ id: number }>();
  if (!row) throw new Error("Booking insert returned no id.");
  return row.id;
}

export interface PendingPaymentInput {
  reference: string;
  kind: "deposit" | "product";
  bookingId?: number | null;
  itemSlug: string;
  itemName: string;
  quantity: number;
  amountPesewas: number;
  chargePesewas: number;
  customerName?: string;
  phone?: string;
  email: string;
  testMode: boolean;
}

export async function recordPendingPayment(db: D1Database, p: PendingPaymentInput): Promise<void> {
  const now = nowIso();
  await db
    .prepare(
      `INSERT OR IGNORE INTO payments (reference, kind, booking_id, item_slug, item_name, quantity, amount_pesewas, charge_pesewas,
         status, customer_name, phone, email, test_mode, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      p.reference,
      p.kind,
      p.bookingId ?? null,
      p.itemSlug,
      p.itemName,
      p.quantity,
      p.amountPesewas,
      p.chargePesewas,
      p.customerName || null,
      p.phone || null,
      p.email,
      p.testMode ? 1 : 0,
      now,
      now,
    )
    .run();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface Expectation {
  kind: "deposit" | "product";
  /** Pesewas Paystack must report: our price plus the processing fee */
  expected: number | null;
  /** Our price in pesewas: what is recorded as revenue */
  base: number | null;
  itemName: string | null;
  itemSlug: string | null;
  quantity: number | null;
}

/**
 * What a Paystack transaction SHOULD have cost.
 * Prefers the amount we recorded when the checkout started (so a price edit
 * during payment cannot cause a false mismatch), then the current catalogue.
 */
export async function resolveExpectation(db: D1Database | null, tx: Pick<VerifiedTransaction, "metadata" | "reference">): Promise<Expectation> {
  if (db) {
    const row = await db
      .prepare("SELECT kind, item_slug, item_name, quantity, amount_pesewas, charge_pesewas FROM payments WHERE reference = ?")
      .bind(tx.reference)
      .first<{ kind: "deposit" | "product"; item_slug: string | null; item_name: string; quantity: number; amount_pesewas: number; charge_pesewas: number | null }>();
    if (row && row.amount_pesewas > 0) {
      // Checkouts from before the fee was added have no charge amount.
      return { kind: row.kind, expected: row.charge_pesewas ?? row.amount_pesewas, base: row.amount_pesewas, itemName: row.item_name, itemSlug: row.item_slug, quantity: row.quantity };
    }
  }
  const { products, treatments, priceGroups } = await getCatalog();
  const meta = isRecord(tx.metadata) ? tx.metadata : {};
  // Set by our own checkout (initialize-transaction); clamp anyway.
  const off = Math.max(0, Math.min(50, Math.trunc(Number(meta.discount_percent)) || 0));
  if (meta.kind === "product") {
    const product = findProduct(meta.product_slug, products);
    // Paystack may hand metadata numbers back as strings ("3").
    const q = Number(meta.quantity);
    const quantity = Number.isInteger(q) ? q : null;
    const full = product && quantity !== null ? productTotalPesewas({ ...product, inStock: true }, quantity) : null;
    const base = full === null ? null : discountPesewas(full, off);
    return {
      kind: "product",
      expected: base === null ? null : chargeFor(base / 100).totalPesewas,
      base,
      itemName: product?.name ?? null,
      itemSlug: product?.slug ?? null,
      quantity,
    };
  }
  const treatment = treatments.find((t) => t.slug === meta.service_slug);
  // Same sum as the checkout: bridal tier and party size (custom fields), the
  // added style and any promotion change the deposit.
  const field = (name: string, max: number): string => {
    const fields: unknown[] = Array.isArray(meta.custom_fields) ? meta.custom_fields : [];
    const hit = fields.find((f): f is Record<string, unknown> => isRecord(f) && f.variable_name === name);
    return typeof hit?.value === "string" ? hit.value.trim().slice(0, max) : "";
  };
  const deposit = treatment
    ? depositFor(treatment, {
        tier: field("tier", 40),
        people: treatment.slug === "bridal-party" ? peopleFromAnswer(field("party", 20)) : 1,
        stylePrice: typeof meta.style === "string" ? stylePrice(meta.style, styleOptions(priceGroups)) : undefined,
        discountPercent: off,
      }) +
      // Add-ons booked with it (src/lib/add-ons.ts), only ones our checkout allows.
      addOnsDeposit(
        (Array.isArray(meta.add_ons) ? meta.add_ons : [])
          .slice(0, 3)
          .map((slug) => treatments.find((t) => t.slug === slug && isAddOn(t.slug)))
          .filter((t): t is NonNullable<typeof t> => !!t),
        off,
      )
    : null;
  return {
    kind: "deposit",
    expected: deposit === null ? null : chargeFor(deposit).totalPesewas,
    base: deposit === null ? null : deposit * 100,
    itemName: treatment?.name ?? null,
    itemSlug: treatment?.slug ?? null,
    quantity: 1,
  };
}

export function isVerifiedPayment(tx: VerifiedTransaction, exp: Expectation): boolean {
  if (tx.status !== "success" || tx.currency !== "GHS" || exp.expected === null) return false;
  // Also accept Paystack adding its own fee on top of our total (a dashboard
  // setting): it reports what we asked for in requested_amount.
  return tx.amount === exp.expected || (tx.requested_amount === exp.expected && tx.amount > exp.expected);
}

/**
 * Stores the outcome Paystack reports for a transaction (from the verify call
 * or the signed webhook). Safe to call repeatedly for the same reference.
 */
export async function applyTransaction(db: D1Database, tx: VerifiedTransaction, known?: Expectation): Promise<void> {
  const exp = known ?? (await resolveExpectation(db, tx));
  const meta = isRecord(tx.metadata) ? tx.metadata : {};
  let status: PaymentStatus;
  if (tx.status === "success") status = isVerifiedPayment(tx, exp) ? "paid" : "mismatch";
  else if (tx.status === "failed" || tx.status === "reversed") status = "failed";
  else if (tx.status === "abandoned") status = "abandoned";
  else status = "pending";

  const bookingId = Number(meta.booking_id);
  const now = nowIso();
  await db
    .prepare(
      `INSERT INTO payments (reference, kind, booking_id, item_slug, item_name, quantity, amount_pesewas, charge_pesewas, paid_pesewas,
         currency, status, email, channel, test_mode, paid_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(reference) DO UPDATE SET
         paid_pesewas = excluded.paid_pesewas,
         currency = excluded.currency,
         status = excluded.status,
         channel = COALESCE(excluded.channel, payments.channel),
         paid_at = COALESCE(excluded.paid_at, payments.paid_at),
         updated_at = excluded.updated_at
       -- Once paid, only another success report may touch the row.
       WHERE payments.status != 'paid' OR excluded.status = 'paid'`,
    )
    .bind(
      tx.reference,
      exp.kind,
      Number.isInteger(bookingId) && bookingId > 0 ? bookingId : null,
      exp.itemSlug,
      exp.itemName ?? "Unknown item",
      exp.quantity ?? 1,
      exp.base ?? 0,
      exp.expected,
      // Revenue is our price; the fee part of the payment belongs to Paystack.
      status === "paid" ? exp.base : tx.amount,
      tx.currency,
      status,
      tx.customer?.email ?? null,
      tx.channel ?? null,
      tx.domain === "test" ? 1 : 0,
      tx.status === "success" ? tx.paid_at : null,
      now,
      now,
    )
    .run();
}

// ---------- Dashboard queries ----------

const BOOKING_SELECT = `SELECT b.*,
  (SELECT SUM(p.paid_pesewas) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid') AS deposit_paid
  FROM bookings b`;

export interface BookingFilter {
  status?: BookingStatus | "all";
  q?: string;
  date?: string;
  limit?: number;
}

export async function listBookings(db: D1Database, f: BookingFilter = {}): Promise<BookingRow[]> {
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.status && f.status !== "all") {
    where.push("b.status = ?");
    args.push(f.status);
  }
  if (f.date) {
    where.push("b.preferred_date = ?");
    args.push(f.date);
  }
  if (f.q) {
    where.push("(b.client_name LIKE ? OR b.phone LIKE ? OR b.service_name LIKE ?)");
    const like = `%${f.q.replace(/[%_]/g, "")}%`;
    args.push(like, like, like);
  }
  const order =
    f.status === "new" || f.status === "all" || !f.status
      ? "b.created_at DESC"
      : "b.preferred_date IS NULL, b.preferred_date ASC, b.created_at DESC";
  const sql = `${BOOKING_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY ${order} LIMIT ?`;
  const { results } = await db.prepare(sql).bind(...args, f.limit ?? 100).all<BookingRow>();
  return results;
}

export async function getBooking(db: D1Database, id: number): Promise<BookingRow | null> {
  return db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).bind(id).first<BookingRow>();
}

export async function bookingCounts(db: D1Database): Promise<Record<BookingStatus, number>> {
  const { results } = await db.prepare("SELECT status, COUNT(*) AS n FROM bookings GROUP BY status").all<{ status: BookingStatus; n: number }>();
  const counts = { new: 0, confirmed: 0, completed: 0, no_show: 0, cancelled: 0 };
  for (const r of results) counts[r.status] = r.n;
  return counts;
}

export async function updateBooking(
  db: D1Database,
  id: number,
  staffId: number,
  fields: { status?: BookingStatus; staffNotes?: string; preferredDate?: string; preferredTime?: string },
): Promise<void> {
  const sets: string[] = [];
  const args: unknown[] = [];
  if (fields.status) {
    sets.push("status = ?");
    args.push(fields.status);
  }
  if (fields.staffNotes !== undefined) {
    sets.push("staff_notes = ?");
    args.push(fields.staffNotes || null);
  }
  if (fields.preferredDate !== undefined) {
    sets.push("preferred_date = ?");
    args.push(fields.preferredDate || null);
  }
  if (fields.preferredTime !== undefined) {
    sets.push("preferred_time = ?");
    args.push(fields.preferredTime || null);
  }
  if (!sets.length) return;
  sets.push("updated_at = ?", "updated_by = ?");
  args.push(nowIso(), staffId, id);
  await db.prepare(`UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`).bind(...args).run();
}

export interface PaymentFilter {
  status?: PaymentStatus | "all";
  kind?: "deposit" | "product" | "all";
  limit?: number;
}

export async function listPayments(db: D1Database, f: PaymentFilter = {}): Promise<PaymentRow[]> {
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.status && f.status !== "all") {
    where.push("status = ?");
    args.push(f.status);
  }
  if (f.kind && f.kind !== "all") {
    where.push("kind = ?");
    args.push(f.kind);
  }
  const sql = `SELECT * FROM payments ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC LIMIT ?`;
  const { results } = await db.prepare(sql).bind(...args, f.limit ?? 100).all<PaymentRow>();
  return results;
}

export async function paymentsForBooking(db: D1Database, bookingId: number): Promise<PaymentRow[]> {
  const { results } = await db.prepare("SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC").bind(bookingId).all<PaymentRow>();
  return results;
}

export async function paidTotalSince(db: D1Database, sinceIso: string): Promise<{ total: number; count: number }> {
  const row = await db
    .prepare("SELECT COALESCE(SUM(paid_pesewas), 0) AS total, COUNT(*) AS count FROM payments WHERE status = 'paid' AND paid_at >= ?")
    .bind(sinceIso)
    .first<{ total: number; count: number }>();
  return { total: row?.total ?? 0, count: row?.count ?? 0 };
}
