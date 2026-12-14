/**
 * The client's private booking page (/my-booking/<token>): change or add
 * services until the booking closes, and review the visit once the studio
 * marks it completed. Every change is kept in booking_changes and the
 * activity log, so the Studio Desk shows who changed what and when.
 *
 * Needs migration 0011. Until it has run, these functions fail quietly
 * (links are simply not offered) so the rest of the site keeps working.
 */
import { legacySelection, parseSelection, selectionName, type BookingSelection } from "@/lib/booking-selection";
import { styleOptions } from "@/lib/styling";
import { getCatalog } from "./catalog";
import { randomToken } from "./crypto";
import { nowIso, todayInGhana } from "./db";
import { siteUrl } from "./notify";
import type { BookingRow } from "./records";
import { logActivity } from "./studio-records";

/** Days a booking without an appointment date stays open for changes. */
export const UNDATED_OPEN_DAYS = 30;

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,64}$/;

export interface ManagedBooking extends BookingRow {
  manage_token: string | null;
  services_json: string | null;
  discount_percent: number | null;
  promo: string | null;
  edit_closed_at: string | null;
}

export type ChangeActor = "client" | "staff" | "system";

export interface BookingChangeRow {
  id: number;
  booking_id: number;
  actor: ChangeActor;
  staff_name: string | null;
  summary: string;
  before_value: string | null;
  after_value: string | null;
  created_at: string;
}

export function newManageToken(): string {
  return randomToken(16);
}

export function manageUrl(token: string): string {
  return `${siteUrl()}/my-booking/${token}`;
}

/** Stores the extras a new website booking carries. Never throws. */
export async function saveBookingExtras(
  db: D1Database,
  bookingId: number,
  x: { token: string; selection: BookingSelection; discountPercent: number; promoId: string | null },
): Promise<void> {
  try {
    await db
      .prepare("UPDATE bookings SET manage_token = COALESCE(manage_token, ?), services_json = ?, discount_percent = ?, promo = ? WHERE id = ?")
      .bind(x.token, JSON.stringify(x.selection), x.discountPercent, x.promoId, bookingId)
      .run();
  } catch (error) {
    console.error("Booking extras not saved (has migration 0011 run?).", error);
  }
}

/** The booking's private link, creating it when missing; null before migration 0011. */
export async function ensureManageToken(db: D1Database, bookingId: number): Promise<string | null> {
  try {
    await db.prepare("UPDATE bookings SET manage_token = ? WHERE id = ? AND manage_token IS NULL").bind(newManageToken(), bookingId).run();
    const row = await db.prepare("SELECT manage_token FROM bookings WHERE id = ?").bind(bookingId).first<{ manage_token: string | null }>();
    return row?.manage_token ?? null;
  } catch {
    return null;
  }
}

/** Replaces the link (the old one stops working). */
export async function replaceManageToken(db: D1Database, bookingId: number): Promise<string | null> {
  try {
    const token = newManageToken();
    await db.prepare("UPDATE bookings SET manage_token = ? WHERE id = ?").bind(token, bookingId).run();
    return token;
  } catch {
    return null;
  }
}

const MANAGED_SELECT = `SELECT b.*,
  (SELECT SUM(p.paid_pesewas) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid') AS deposit_paid
  FROM bookings b`;

export async function findBookingByToken(db: D1Database, token: string): Promise<ManagedBooking | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  try {
    return await db.prepare(`${MANAGED_SELECT} WHERE b.manage_token = ?`).bind(token).first<ManagedBooking>();
  } catch {
    return null;
  }
}

/** The booking with its 0011 columns; the columns read as null before the migration. */
export async function getManagedBooking(db: D1Database, id: number): Promise<ManagedBooking | null> {
  try {
    return await db.prepare(`${MANAGED_SELECT} WHERE b.id = ?`).bind(id).first<ManagedBooking>();
  } catch {
    return null;
  }
}

export interface EditState {
  open: boolean;
  /** Last day changes are allowed (YYYY-MM-DD), when known */
  closesOn: string | null;
  /** Why changes are closed, in the client's words */
  reason?: string;
}

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Changes stay open until the end of the appointment day (Ghana time), so a
 * client who decides at the studio can still update the booking. They close
 * earlier when the visit is completed, cancelled or marked a no-show, or
 * when the studio closes them. Undated bookings close after UNDATED_OPEN_DAYS.
 */
export function editState(b: Pick<ManagedBooking, "status" | "preferred_date" | "created_at" | "edit_closed_at" | "service_slug">, today = todayInGhana()): EditState {
  const closesOn = b.preferred_date ?? addDays(b.created_at, UNDATED_OPEN_DAYS);
  if (b.service_slug === "online-hair-consultation") return { open: false, closesOn, reason: "Online consultations can't be changed here. Message us on WhatsApp instead." };
  if (b.status === "completed") return { open: false, closesOn, reason: "This visit is complete, so the booking is closed." };
  if (b.status === "cancelled") return { open: false, closesOn, reason: "This booking was cancelled." };
  if (b.status === "no_show") return { open: false, closesOn, reason: "This booking closed after the appointment day." };
  if (b.edit_closed_at) return { open: false, closesOn, reason: "This booking is closed for changes. Message us on WhatsApp if you need anything." };
  if (today > closesOn) return { open: false, closesOn, reason: "This booking closed after the appointment day." };
  return { open: true, closesOn };
}

/** The booking's current selection (stored, or worked out from older bookings). */
export async function currentSelection(b: Pick<ManagedBooking, "services_json" | "service_slug" | "service_name">): Promise<BookingSelection | null> {
  const stored = parseSelection(b.services_json);
  if (stored) return stored;
  const { allTreatments, priceGroups } = await getCatalog();
  return legacySelection(b, allTreatments, styleOptions(priceGroups));
}

export async function recordChange(
  db: D1Database,
  c: { bookingId: number; actor: ChangeActor; staffId?: number | null; summary: string; before?: string | null; after?: string | null },
): Promise<void> {
  try {
    await db
      .prepare(
        "INSERT INTO booking_changes (booking_id, actor, staff_id, summary, before_value, after_value, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(c.bookingId, c.actor, c.staffId ?? null, c.summary.slice(0, 300), c.before ?? null, c.after ?? null, nowIso())
      .run();
  } catch (error) {
    console.error("Booking change not recorded (has migration 0011 run?).", error);
  }
}

export async function listChanges(db: D1Database, bookingId: number): Promise<BookingChangeRow[] | null> {
  try {
    const { results } = await db
      .prepare(
        `SELECT c.*, s.name AS staff_name FROM booking_changes c LEFT JOIN staff s ON s.id = c.staff_id
         WHERE c.booking_id = ? ORDER BY c.created_at DESC, c.id DESC`,
      )
      .bind(bookingId)
      .all<BookingChangeRow>();
    return results;
  } catch {
    return null;
  }
}

/** Saves a client's new services. The caller has checked the selection and that the booking is open. */
export async function changeServices(db: D1Database, b: ManagedBooking, selection: BookingSelection): Promise<{ changed: boolean; name: string }> {
  const { allTreatments } = await getCatalog();
  const name = selectionName(selection, allTreatments).slice(0, 200);
  const before = b.service_name;
  const json = JSON.stringify(selection);
  if (json === b.services_json || (name === before && selection.services[0] === b.service_slug && !b.services_json)) {
    return { changed: false, name };
  }
  await db
    .prepare("UPDATE bookings SET service_slug = ?, service_name = ?, services_json = ?, updated_at = ?, updated_by = NULL WHERE id = ?")
    .bind(selection.services[0], name, json, nowIso(), b.id)
    .run();
  await recordChange(db, { bookingId: b.id, actor: "client", summary: `Client changed the services`, before, after: name });
  await logActivity(db, null, "booking", `${b.client_name} changed their booking: ${before} → ${name}`, `/admin/bookings/${b.id}`);
  return { changed: true, name };
}

export async function setEditClosed(db: D1Database, bookingId: number, closed: boolean, staffId: number): Promise<boolean> {
  try {
    await db.prepare("UPDATE bookings SET edit_closed_at = ? WHERE id = ?").bind(closed ? nowIso() : null, bookingId).run();
  } catch {
    return false;
  }
  await recordChange(db, {
    bookingId,
    actor: "staff",
    staffId,
    summary: closed ? "Studio closed the booking for client changes" : "Studio reopened the booking for client changes",
  });
  return true;
}

/**
 * Run by the cron: records the close of every open booking whose appointment
 * day has passed (or that stayed undated too long). The booking page already
 * treats them as closed; this puts the moment on record for the studio.
 */
export async function closeExpiredBookings(db: D1Database, today = todayInGhana()): Promise<number> {
  try {
    const undatedBefore = new Date(Date.parse(`${today}T00:00:00Z`) - UNDATED_OPEN_DAYS * 86_400_000).toISOString();
    const { results } = await db
      .prepare(
        `SELECT id, preferred_date FROM bookings
         WHERE edit_closed_at IS NULL AND manage_token IS NOT NULL AND status IN ('new', 'confirmed')
           AND ((preferred_date IS NOT NULL AND preferred_date < ?) OR (preferred_date IS NULL AND created_at < ?))
         LIMIT 200`,
      )
      .bind(today, undatedBefore)
      .all<{ id: number; preferred_date: string | null }>();
    for (const r of results) {
      await db.prepare("UPDATE bookings SET edit_closed_at = ? WHERE id = ? AND edit_closed_at IS NULL").bind(nowIso(), r.id).run();
      await recordChange(db, {
        bookingId: r.id,
        actor: "system",
        summary: r.preferred_date ? "Closed for changes automatically after the appointment day" : `Closed for changes automatically after ${UNDATED_OPEN_DAYS} days without a date`,
      });
    }
    return results.length;
  } catch {
    return 0;
  }
}

// ---------- Client reviews ----------

export interface ClientReview {
  id: number;
  rating: number;
  body: string;
  author: string;
  visible: number;
  created_at: string;
  updated_at: string;
}

export async function clientReviewFor(db: D1Database, bookingId: number): Promise<ClientReview | null> {
  try {
    return await db
      .prepare("SELECT id, rating, body, author, visible, created_at, updated_at FROM reviews WHERE booking_id = ? AND source = 'client'")
      .bind(bookingId)
      .first<ClientReview>();
  } catch {
    return null;
  }
}

/** "Ama Mensah" → "Ama M." (what shows on the website unless the client changes it). */
export function publicName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Client";
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

/**
 * Saves the client's review of a completed visit. New and edited reviews wait
 * for the owner to approve them in the Studio Desk before they show.
 */
export async function saveClientReview(
  db: D1Database,
  b: ManagedBooking,
  r: { rating: number; body: string; author: string },
): Promise<{ created: boolean }> {
  const now = nowIso();
  const existing = await clientReviewFor(db, b.id);
  if (existing) {
    await db
      .prepare("UPDATE reviews SET rating = ?, body = ?, author = ?, visible = 0, updated_at = ?, updated_by = NULL WHERE id = ?")
      .bind(r.rating, r.body, r.author, now, existing.id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO reviews (author, rating, body, review_date, service, visible, sort_order, created_at, updated_at, updated_by, source, booking_id)
         VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?, NULL, 'client', ?)`,
      )
      .bind(r.author, r.rating, r.body, now.slice(0, 10), b.service_name.slice(0, 80), now, now, b.id)
      .run();
  }
  const verb = existing ? "updated their review" : "left a review";
  await recordChange(db, { bookingId: b.id, actor: "client", summary: `Client ${verb} (${r.rating} of 5 stars)`, after: r.body.slice(0, 300) });
  await logActivity(db, null, "content", `${b.client_name} ${verb}: ${r.rating} of 5 stars for ${b.service_name}. Waiting for approval.`, "/admin/reviews");
  return { created: !existing };
}
