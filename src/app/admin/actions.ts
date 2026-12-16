"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PILLARS } from "@/lib/site";
import { depositFor } from "@/lib/deposits";
import { PRODUCTS } from "@/lib/products";
import { findPriceSection } from "@/lib/price-sections";
import { findPhotoSlot, getCatalog } from "@/lib/server/catalog";
import { STUDIO_METHODS, STUDIO_METHOD_LABELS, addStudioPayment, logActivity, type StudioMethod } from "@/lib/server/studio-records";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createGuideGrant, revokeGuideGrant } from "@/lib/server/guides";
import { whatsappLink } from "@/lib/admin-format";
import { BOOKING_STATUS_LABELS, isBookingStatus } from "@/lib/admin-labels";
import { getDb, nowIso, todayInGhana } from "@/lib/server/db";
import { dayOffMessage } from "@/lib/days-off";
import {
  MIN_PASSWORD_LENGTH,
  requireStaff,
  requestPasswordReset,
  resendLoginCode,
  resetPasswordWithLink,
  setPassword,
  signIn,
  signOut,
  verifyLoginCode,
  type Role,
} from "@/lib/server/auth";
import { hashPassword, temporaryPassword, verifyPassword } from "@/lib/server/crypto";
import { cleanDate, cleanText, createBooking, getBooking, updateBooking } from "@/lib/server/records";
import { appointmentStart, notifyBooking, sendSms, unsentKinds } from "@/lib/server/notify";
import { afterBookingPaid } from "@/lib/server/booking-payments";
import { overLimit } from "@/lib/server/rate-limit";
import { notifyWaitlistOfSlot } from "@/lib/server/waitlist";
import { REWARD_NAME, STARS_FOR_REWARD, referralSummary } from "@/lib/server/referrals";
import { ensureManageToken, manageUrl, recordChange, replaceManageToken, setEditClosed } from "@/lib/server/booking-manage";

export interface FormState {
  error?: string;
  message?: string;
  /** Shown once, e.g. a new staff member's temporary password */
  secret?: string;
  /** Full page load to this address (used after sign-in steps, so new cookies apply) */
  next?: string;
}

function requireDb(): D1Database {
  const db = getDb();
  if (!db) throw new Error("The dashboard database is not connected.");
  return db;
}

function str(form: FormData, key: string, max = 200): string {
  return cleanText(form.get(key), max);
}

// ---------- Sign in / out ----------

export async function signInAction(_prev: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  if (!db) return { error: "The dashboard is not connected yet." };
  const result = await signIn(db, str(form, "email", 254), String(form.get("password") ?? ""));
  if (!result.ok) return { error: result.error };
  if (result.needsCode) return { next: "/admin/login/verify" };
  await logActivity(db, result.staff.id, "team", `${result.staff.name} signed in (password only: email codes not available)`);
  return { next: result.staff.mustChangePassword ? "/admin/welcome" : "/admin" };
}

export async function verifyCodeAction(_prev: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  if (!db) return { error: "The dashboard is not connected yet." };
  const result = await verifyLoginCode(db, str(form, "code", 12));
  if (!result.ok) {
    if (result.expired) return { next: "/admin/login?expired=1" };
    return { error: result.error };
  }
  await logActivity(db, result.staff.id, "team", `${result.staff.name} signed in (email code)`);
  return { next: result.staff.mustChangePassword ? "/admin/welcome" : "/admin" };
}

export async function resendCodeAction(): Promise<FormState> {
  const db = getDb();
  if (!db) return { error: "The dashboard is not connected yet." };
  return (await resendLoginCode(db)) ? { message: "A new code is on its way." } : { error: "Could not send a new code right now. Please wait a few minutes, or sign in again." };
}

export async function signOutAction() {
  await signOut();
  redirect("/admin/login");
}

// ---------- Passwords ----------

function checkNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== confirm) return "The two passwords do not match.";
  return null;
}

export async function changePasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const current = String(form.get("current") ?? "");
  const password = String(form.get("password") ?? "");
  const problem = checkNewPassword(password, String(form.get("confirm") ?? ""));
  if (problem) return { error: problem };

  const row = await db.prepare("SELECT password_hash FROM staff WHERE id = ?").bind(staff.id).first<{ password_hash: string }>();
  if (!row || !(await verifyPassword(current, row.password_hash))) return { error: "Your current password is not correct." };
  if (current === password) return { error: "Choose a password different from the current one." };

  await setPassword(db, staff.id, password, { keepCurrentSession: true, mustChange: false });
  if (staff.mustChangePassword) redirect("/admin");
  return { message: "Password changed. Other devices have been signed out." };
}

export async function forgotPasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  if (!db) return { error: "The dashboard is not connected yet." };
  const result = await requestPasswordReset(db, str(form, "email", 254));
  if (!result.ok) return { error: result.error };
  if (!result.emailReady) {
    return { error: "Password reset by email is not set up on this site yet. Please ask the owner to give you a new password from the Team page." };
  }
  return {
    message: "If that email belongs to a Studio Desk account, a reset link is on its way. It works once and expires in 30 minutes. Check your spam folder too.",
  };
}

export async function resetPasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  if (!db) return { error: "The dashboard is not connected yet." };
  const password = String(form.get("password") ?? "");
  const problem = checkNewPassword(password, String(form.get("confirm") ?? ""));
  if (problem) return { error: problem };
  const staff = await resetPasswordWithLink(db, String(form.get("token") ?? "").slice(0, 100), password);
  if (!staff) return { next: "/admin/reset?expired=1" };
  await logActivity(db, staff.id, "team", `${staff.name} reset their password with an email link`, "/admin/team");
  return { next: "/admin/login?reset=1" };
}

// ---------- Bookings ----------

export async function updateBookingAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id < 1) return { error: "Unknown booking." };

  const status = form.get("status");
  const fields: Parameters<typeof updateBooking>[3] = {};
  if (status !== null) {
    if (!isBookingStatus(status)) return { error: "Unknown status." };
    fields.status = status;
  }
  if (form.has("staffNotes")) fields.staffNotes = str(form, "staffNotes", 2000);
  if (form.has("preferredDate")) {
    const raw = str(form, "preferredDate", 10);
    const date = cleanDate(raw);
    if (raw && !date) return { error: "Please pick a valid date." };
    const closed = await holidayError(date);
    if (closed) return { error: closed };
    fields.preferredDate = date;
  }
  if (form.has("preferredTime")) fields.preferredTime = str(form, "preferredTime", 20);

  const before = await getBooking(db, id);
  await updateBooking(db, id, staff.id, fields);
  if (fields.status && fields.status !== before?.status) await afterStatusChange(db, id, fields.status);
  const changed = [fields.status && `status → ${fields.status}`, fields.preferredDate !== undefined && "date/time", fields.staffNotes !== undefined && "notes"].filter(Boolean).join(", ");
  const was = [before?.preferred_date, before?.preferred_time].filter(Boolean).join(" ");
  const now = [fields.preferredDate ?? before?.preferred_date, fields.preferredTime ?? before?.preferred_time].filter(Boolean).join(" ");
  if (before && (fields.preferredDate !== undefined || fields.preferredTime !== undefined) && was !== now) {
    await recordChange(db, { bookingId: id, actor: "staff", staffId: staff.id, summary: "Studio changed the date or time", before: was || null, after: now || null });
  }
  if (before && fields.status && fields.status !== before.status) {
    await recordChange(db, { bookingId: id, actor: "staff", staffId: staff.id, summary: `Studio marked the booking ${BOOKING_STATUS_LABELS[fields.status].toLowerCase()}` });
  }
  await logActivity(db, staff.id, "booking", `Booking #${id} updated (${changed})`, `/admin/bookings/${id}`);
  revalidatePath("/admin", "layout");
  return { message: "Saved." };
}

/** One-tap status buttons on the list and detail pages. */
export async function setBookingStatusAction(form: FormData) {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  const status = form.get("status");
  if (!Number.isInteger(id) || !isBookingStatus(status)) return;
  await updateBooking(db, id, staff.id, { status });
  await recordChange(db, { bookingId: id, actor: "staff", staffId: staff.id, summary: `Studio marked the booking ${BOOKING_STATUS_LABELS[status].toLowerCase()}` });
  const who = await db.prepare("SELECT client_name, service_name FROM bookings WHERE id = ?").bind(id).first<{ client_name: string; service_name: string }>();
  await logActivity(db, staff.id, "booking", `${who?.client_name ?? `Booking #${id}`} (${who?.service_name ?? ""}) marked ${BOOKING_STATUS_LABELS[status].toLowerCase()}`, `/admin/bookings/${id}`);
  await afterStatusChange(db, id, status);
  revalidatePath("/admin", "layout");
}

/**
 * Completed → nothing is sent: staff approve the thank-you (sendThankYouAction).
 * Cancelled / no-show → the freed slot goes to the waiting list.
 */
async function afterStatusChange(db: D1Database, id: number, status: string) {
  const booking = await getBooking(db, id);
  if (!booking) return;
  const { settings, allTreatments } = await getCatalog();
  if (status === "cancelled" || status === "no_show") {
    const categoryOf = (slug: string | null) => allTreatments.find((t) => t.slug === slug)?.category ?? null;
    const told = await notifyWaitlistOfSlot(
      db,
      {
        serviceSlug: booking.service_slug,
        // The service alone: this client's own styling is not part of the free slot.
        serviceName: allTreatments.find((t) => t.slug === booking.service_slug)?.name ?? booking.service_name,
        category: categoryOf(booking.service_slug),
        date: booking.preferred_date,
        time: booking.preferred_time,
      },
      categoryOf,
    ).catch(() => 0);
    if (told) await logActivity(db, null, "booking", `${told} waiting-list client${told === 1 ? "" : "s"} told about the free ${booking.service_name} slot`, "/admin/waitlist");
  }
}

/** Staff forms refuse holiday breaks too (src/lib/days-off.ts), with the same wording. */
async function holidayError(date: string): Promise<string | null> {
  if (!date) return null;
  const { settings } = await getCatalog();
  const message = dayOffMessage(date, settings.hours.filter((h) => h.closed).map((h) => h.day), todayInGhana());
  return message ? `The studio is closed that day (holiday). ${message.replace(/^We're closed for [^.]*\. /, "")}`.replace(/We'd love to see you on/, "Open days nearby:") : null;
}

/** Moves a booking to a new date/time; keeps the old slot on record and re-arms the 1-hour reminder. */
export async function postponeBookingAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  const booking = await getBooking(db, id);
  if (!booking) return { error: "Unknown booking." };
  const date = cleanDate(str(form, "date", 10));
  const time = str(form, "time", 40);
  if (!date) return { error: "Please choose the new date." };
  const closed = await holidayError(date);
  if (closed) return { error: closed };
  if (date === booking.preferred_date && time === (booking.preferred_time ?? "")) return { error: "That is the same date and time." };
  const was = [booking.preferred_date, booking.preferred_time].filter(Boolean).join(" ");
  await db.batch([
    db
      .prepare("UPDATE bookings SET preferred_date = ?, preferred_time = ?, postponed_from = ?, status = 'confirmed', updated_at = ?, updated_by = ? WHERE id = ?")
      .bind(date, time || null, was || null, nowIso(), staff.id, id),
    db.prepare("DELETE FROM notifications WHERE booking_id = ? AND kind = 'reminder_hour'").bind(id),
  ]);
  await logActivity(db, staff.id, "booking", `${booking.client_name}'s ${booking.service_name} postponed from ${was || "no date"} to ${date} ${time}`, `/admin/bookings/${id}`);
  await recordChange(db, { bookingId: id, actor: "staff", staffId: staff.id, summary: "Studio postponed the booking", before: was || null, after: `${date} ${time}`.trim() });
  // A new date reopens client changes if they closed after the old date (needs migration 0011).
  await db.prepare("UPDATE bookings SET edit_closed_at = NULL WHERE id = ?").bind(id).run().catch(() => {});
  revalidatePath("/admin", "layout");
  return { message: "Booking postponed. Let the client know the new date and time." };
}

export async function redeemReferralRewardAction(form: FormData) {
  const staff = await requireStaff();
  const db = requireDb();
  const key = str(form, "key", 9);
  const name = str(form, "name", 120);
  const summary = await referralSummary(db, key);
  if (summary.rewardsDue < 1) return;
  await db
    .prepare("INSERT INTO referral_rewards (client_key, client_name, stars_used, note, redeemed_at, redeemed_by) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(key, name, STARS_FOR_REWARD, REWARD_NAME, nowIso(), staff.id)
    .run();
  await logActivity(db, staff.id, "booking", `${name} used ${STARS_FOR_REWARD} referral stars: ${REWARD_NAME}`, `/admin/clients/${key}`);
  revalidatePath("/admin", "layout");
}

export async function setWaitlistStatusAction(form: FormData) {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  const status = form.get("status");
  if (!Number.isInteger(id) || !["waiting", "booked", "removed"].includes(String(status))) return;
  await db.prepare("UPDATE waitlist SET status = ? WHERE id = ?").bind(String(status), id).run();
  await logActivity(db, staff.id, "booking", `Waiting-list entry #${id} marked ${status}`, "/admin/waitlist");
  revalidatePath("/admin/waitlist");
}

export async function createBookingAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const clientName = str(form, "clientName", 120);
  const phone = str(form, "phone", 40);
  const serviceSlug = str(form, "service", 80);
  const treatment = (await getCatalog()).allTreatments.find((t) => t.slug === serviceSlug);
  const otherService = str(form, "otherService", 120);
  const serviceName = treatment?.name ?? otherService;
  if (clientName.length < 2) return { error: "Please enter the client's name." };
  if (!/\d{6,}/.test(phone.replace(/\D/g, ""))) return { error: "Please enter a phone number." };
  if (!serviceName) return { error: "Please choose a service (or type one under Other)." };
  const rawDate = str(form, "preferredDate", 10);
  if (rawDate && !cleanDate(rawDate)) return { error: "Please pick a valid date." };
  const closed = await holidayError(cleanDate(rawDate));
  if (closed) return { error: closed };

  const status = form.get("status");
  const id = await createBooking(db, {
    clientName,
    phone,
    email: str(form, "email", 254),
    serviceSlug: treatment?.slug ?? null,
    serviceName,
    preferredDate: cleanDate(rawDate),
    preferredTime: str(form, "preferredTime", 20),
    clientNotes: str(form, "clientNotes", 1000),
    source: "staff",
    status: isBookingStatus(status) ? status : "confirmed",
    createdBy: staff.id,
  });
  await logActivity(db, staff.id, "booking", `Added booking for ${clientName} (${serviceName})`, `/admin/bookings/${id}`);
  // A private link the studio can send, so the client can change services too.
  await ensureManageToken(db, id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/bookings/${id}?created=1`);
}

// ---------- Payments ----------

export async function setFulfilledAction(form: FormData) {
  await requireStaff();
  const db = requireDb();
  const reference = str(form, "reference", 100);
  const fulfilled = form.get("fulfilled") === "1" ? 1 : 0;
  await db
    .prepare("UPDATE payments SET fulfilled = ?, updated_at = ? WHERE reference = ? AND kind = 'product' AND status = 'paid'")
    .bind(fulfilled, nowIso(), reference)
    .run();
  const staffRow = await requireStaff();
  await logActivity(db, staffRow.id, "payment", `Order ${reference} marked ${fulfilled ? "handed over" : "not handed over"}`, "/admin/payments?kind=product");
  revalidatePath("/admin", "layout");
}

// ---------- Team (owner only) ----------

function parseRole(value: FormDataEntryValue | null): Role | null {
  return value === "owner" || value === "frontdesk" ? value : null;
}

export async function addStaffAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("owner");
  const db = requireDb();
  const name = str(form, "name", 80);
  const email = str(form, "email", 254).toLowerCase();
  const role = parseRole(form.get("role"));
  if (name.length < 2) return { error: "Please enter their name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email address." };
  if (!role) return { error: "Please choose a role." };

  const existing = await db.prepare("SELECT id FROM staff WHERE email = ?").bind(email).first();
  if (existing) return { error: "Someone with that email already has an account." };

  const password = temporaryPassword();
  await db
    .prepare("INSERT INTO staff (email, name, role, password_hash, must_change_password, created_at) VALUES (?, ?, ?, ?, 1, ?)")
    .bind(email, name, role, await hashPassword(password), nowIso())
    .run();
  const owner = await requireStaff("owner");
  await logActivity(db, owner.id, "team", `Added ${name} (${role === "owner" ? "Owner" : "Front desk"})`, "/admin/team");
  revalidatePath("/admin/team");
  return {
    message: `${name} can now sign in with ${email} and this temporary password. They will be asked to choose their own.`,
    secret: password,
  };
}

async function otherActiveOwners(db: D1Database, exceptId: number): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM staff WHERE role = 'owner' AND active = 1 AND id != ?")
    .bind(exceptId)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export async function updateStaffAction(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff("owner");
  const db = requireDb();
  const id = Number(form.get("id"));
  const target = await db.prepare("SELECT id, name, role, active FROM staff WHERE id = ?").bind(id).first<{ id: number; name: string; role: Role; active: number }>();
  if (!target) return { error: "Unknown team member." };
  const intent = form.get("intent");

  if (intent === "reset") {
    const password = temporaryPassword();
    await setPassword(db, id, password, { keepCurrentSession: false, mustChange: true });
    await logActivity(db, me.id, "team", `New temporary password for ${target.name}`, "/admin/team");
    revalidatePath("/admin/team");
    return { message: `New temporary password for ${target.name}. Their other sign-ins were ended.`, secret: password };
  }

  // Never leave the studio without an active owner.
  const losesOwner =
    (intent === "deactivate" && target.role === "owner") || (intent === "role" && target.role === "owner" && form.get("role") !== "owner");
  if (losesOwner && (await otherActiveOwners(db, id)) === 0) {
    return { error: "There must always be at least one active owner." };
  }

  if (intent === "deactivate" || intent === "activate") {
    if (id === me.id) return { error: "You cannot deactivate your own account." };
    const active = intent === "activate" ? 1 : 0;
    await db.batch([
      db.prepare("UPDATE staff SET active = ? WHERE id = ?").bind(active, id),
      db.prepare("DELETE FROM sessions WHERE staff_id = ?").bind(id),
    ]);
    await logActivity(db, me.id, "team", `${target.name}'s access turned ${active ? "on" : "off"}`, "/admin/team");
    revalidatePath("/admin/team");
    return { message: `${target.name} ${active ? "can sign in again" : "can no longer sign in"}.` };
  }

  if (intent === "role") {
    const role = parseRole(form.get("role"));
    if (!role) return { error: "Unknown role." };
    await db.prepare("UPDATE staff SET role = ? WHERE id = ?").bind(role, id).run();
    await logActivity(db, me.id, "team", `${target.name} is now ${role === "owner" ? "an owner" : "front desk"}`, "/admin/team");
    revalidatePath("/admin", "layout");
    return { message: `${target.name}'s role was updated.` };
  }
  return { error: "Unknown action." };
}

// ---------- Prices & stock (phase 2) ----------

/** "120", "85.5", "GHS 1,200.00" → pesewas; "" → null; invalid → NaN. */
function parseGhsToPesewas(raw: string): number | null {
  const cleaned = raw.replace(/ghs|₵|,|\s/gi, "");
  if (!cleaned) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(cleaned)) return Number.NaN;
  return Math.round(Number(cleaned) * 100);
}

function refreshCatalog() {
  revalidatePath("/", "layout");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

function uniqueSlug(base: string, taken: string[]): string {
  const root = base || "item";
  let slug = root;
  for (let i = 2; taken.includes(slug); i++) slug = `${root}-${i}`;
  return slug;
}

/** Lines of a textarea → a clean list (empty lines dropped). */
function lines(form: FormData, key: string, maxItems = 12, maxLen = 200): string[] {
  return String(form.get(key) ?? "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

/** Makes sure a product has a settings row (with its current values) before a partial update. */
async function ensureProductRow(db: D1Database, slug: string, staffId: number) {
  const code = PRODUCTS.find((p) => p.slug === slug);
  await db
    .prepare(
      `INSERT OR IGNORE INTO product_settings (slug, price_pesewas, in_stock, updated_at, updated_by)
       VALUES (?, ?, 1, ?, ?)`,
    )
    .bind(slug, code?.price === undefined ? null : Math.round(code.price * 100), nowIso(), staffId)
    .run();
}

async function ensureServiceRow(db: D1Database, slug: string, staffId: number) {
  await db
    .prepare("INSERT OR IGNORE INTO service_settings (slug, updated_at, updated_by) VALUES (?, ?, ?)")
    .bind(slug, nowIso(), staffId)
    .run();
}

/**
 * Saves a product. Front desk can only change stock. The owner can also set the
 * price and, from the details page (full=1), name, description, best-seller
 * and whether it shows on the website.
 */
export async function saveProductAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const { allProducts } = await getCatalog();
  const product = allProducts.find((p) => p.slug === slug);
  if (!product) return { error: "Unknown product." };
  const inStock = form.get("inStock") === "on" ? 1 : 0;

  await ensureProductRow(db, slug, staff.id);
  const sets = ["in_stock = ?"];
  const args: unknown[] = [inStock];
  let priceText = "";

  if (staff.role === "owner") {
    const parsed = parseGhsToPesewas(str(form, "price", 20));
    if (Number.isNaN(parsed)) return { error: "Enter the price as a number, e.g. 120 or 85.50 (leave empty for WhatsApp only)." };
    if (parsed !== null && parsed < 100) return { error: "The lowest online price is GHS 1.00." };
    sets.push("price_pesewas = ?");
    args.push(parsed);
    priceText = parsed === null ? "WhatsApp only" : `GHS ${(parsed / 100).toFixed(2)} online`;

    if (form.has("description")) {
      const text = str(form, "description", 600);
      if (text.length < 10) return { error: "Please keep a short description (at least a few words)." };
      sets.push("description = ?");
      args.push(text);
    }
    if (form.get("full") === "1") {
      const name = str(form, "name", 80);
      if (name.length < 2) return { error: "Please enter the product name." };
      sets.push("name = ?", "featured = ?", "hidden = ?");
      args.push(name, form.get("featured") === "on" ? 1 : 0, form.get("visible") === "on" ? 0 : 1);
    }
  }

  sets.push("updated_at = ?", "updated_by = ?");
  args.push(nowIso(), staff.id, slug);
  await db.prepare(`UPDATE product_settings SET ${sets.join(", ")} WHERE slug = ?`).bind(...args).run();
  await logActivity(
    db,
    staff.id,
    "product",
    `${product.name}: ${[priceText, inStock ? "in stock" : "out of stock"].filter(Boolean).join(", ")}${form.get("full") === "1" ? " (details updated)" : ""}`,
    `/admin/catalog/products/${slug}`,
  );
  refreshCatalog();
  return { message: `Saved${priceText ? `: ${priceText}` : ""}, ${inStock ? "in stock" : "out of stock"}.` };
}

export async function createProductAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const name = str(form, "name", 80);
  const description = str(form, "description", 600);
  if (name.length < 2) return { error: "Please enter the product name." };
  if (description.length < 10) return { error: "Please add a short description (a sentence or two)." };
  const price = parseGhsToPesewas(str(form, "price", 20));
  if (Number.isNaN(price)) return { error: "Enter the price as a number, e.g. 120 (leave empty for WhatsApp only)." };
  if (price !== null && price < 100) return { error: "The lowest online price is GHS 1.00." };

  const { allProducts } = await getCatalog();
  const slug = uniqueSlug(slugify(name), [...allProducts.map((p) => p.slug), "new"]);
  await db
    .prepare(
      `INSERT INTO product_settings (slug, name, description, price_pesewas, in_stock, featured, hidden, is_custom, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, ?, 1, 0, 0, 1, ?, ?, ?)`,
    )
    .bind(slug, name, description, price, nowIso(), nowIso(), staff.id)
    .run();
  await logActivity(db, staff.id, "product", `Added product “${name}”`, `/admin/catalog/products/${slug}`);
  refreshCatalog();
  redirect(`/admin/catalog/products/${slug}?created=1`);
}

/** Dashboard-added products can be deleted; built-in ones can only be hidden. */
export async function deleteProductAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const row = await db.prepare("SELECT name FROM product_settings WHERE slug = ? AND is_custom = 1").bind(slug).first<{ name: string }>();
  if (!row) return;
  await db.batch([
    db.prepare("DELETE FROM product_settings WHERE slug = ?").bind(slug),
    db.prepare("DELETE FROM image_settings WHERE slot = ?").bind(`product-${slug}`),
  ]);
  try {
    // Its extra photos (migration 0012); the files left in R2 are harmless.
    await db.prepare("DELETE FROM library_photos WHERE kind = 'product' AND product = ?").bind(slug).run();
  } catch {
    // Table not there yet.
  }
  await logActivity(db, staff.id, "product", `Deleted product “${row.name}”`);
  refreshCatalog();
  redirect("/admin/catalog");
}

/**
 * Saves a service. Quick edit (list): price text and deposit. Details page
 * (full=1): every text field and whether it shows on the website.
 */
export async function saveServiceAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const { allTreatments } = await getCatalog();
  const treatment = allTreatments.find((t) => t.slug === slug);
  if (!treatment) return { error: "Unknown service." };
  const priceGuide = str(form, "priceGuide", 120);
  if (priceGuide.length < 2) return { error: "Please enter the price text clients will see." };
  const base = parseGhsToPesewas(str(form, "basePrice", 20));
  if (Number.isNaN(base)) return { error: "Enter the price for the deposit as a number, e.g. 150 (or leave it empty)." };
  const basePrice = base === null ? null : base / 100;
  const deposit = depositFor({ slug, priceGuide, basePrice: basePrice ?? undefined, depositAmount: treatment.depositAmount });

  await ensureServiceRow(db, slug, staff.id);
  const sets = ["price_guide = ?", "base_price_ghs = ?"];
  const args: unknown[] = [priceGuide, basePrice];
  if (form.get("full") === "1") {
    const name = str(form, "name", 80);
    const shortNote = str(form, "shortNote", 160);
    const description = str(form, "description", 1500);
    if (name.length < 2) return { error: "Please enter the service name." };
    if (shortNote.length < 5) return { error: "Please add a one-line summary." };
    if (description.length < 20) return { error: "Please add a description of a sentence or two." };
    sets.push("name = ?", "short_note = ?", "description = ?", "duration = ?", "benefits = ?", "steps = ?", "suitable_for = ?", "hidden = ?");
    args.push(
      name,
      shortNote,
      description,
      str(form, "duration", 60),
      JSON.stringify(lines(form, "benefits")),
      JSON.stringify(lines(form, "steps")),
      str(form, "suitableFor", 300),
      form.get("visible") === "on" ? 0 : 1,
    );
  }
  sets.push("updated_at = ?", "updated_by = ?");
  args.push(nowIso(), staff.id, slug);
  await db.prepare(`UPDATE service_settings SET ${sets.join(", ")} WHERE slug = ?`).bind(...args).run();
  await logActivity(
    db,
    staff.id,
    "service",
    `${treatment.name}: price “${priceGuide}”, booking payment GHS ${deposit}${form.get("full") === "1" ? " (details updated)" : ""}`,
    `/admin/catalog/services/${slug}`,
  );
  refreshCatalog();
  return { message: `Saved. Clients pay GHS ${deposit} when booking online.` };
}

export async function createServiceAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const category = str(form, "category", 20);
  if (!PILLARS.some((p) => p.id === category)) return { error: "Please choose a category." };
  const name = str(form, "name", 80);
  const shortNote = str(form, "shortNote", 160);
  const priceGuide = str(form, "priceGuide", 120);
  const deposit = 50;
  if (name.length < 2) return { error: "Please enter the service name." };
  if (shortNote.length < 5) return { error: "Please add a one-line summary." };
  if (priceGuide.length < 2) return { error: "Please enter the price clients will see, e.g. GHS 150." };
  if (!/ghs\s*\d/i.test(priceGuide)) return { error: "Include the price in cedis, e.g. “GHS 150” or “From GHS 200”, so the 50% deposit can be worked out." };

  const { allTreatments } = await getCatalog();
  const slug = uniqueSlug(slugify(name), [...allTreatments.map((t) => t.slug), "new"]);
  await db
    .prepare(
      `INSERT INTO service_settings (slug, category, name, short_note, description, price_guide, deposit_ghs, benefits, steps, hidden, is_custom, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, '[]', '[]', 1, 1, ?, ?, ?)`,
    )
    .bind(slug, category, name, shortNote, shortNote, priceGuide, deposit, nowIso(), nowIso(), staff.id)
    .run();
  await logActivity(db, staff.id, "service", `Added service “${name}” (hidden until published)`, `/admin/catalog/services/${slug}`);
  refreshCatalog();
  redirect(`/admin/catalog/services/${slug}?created=1`);
}

export async function deleteServiceAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const row = await db.prepare("SELECT name FROM service_settings WHERE slug = ? AND is_custom = 1").bind(slug).first<{ name: string }>();
  if (!row) return;
  await db.batch([
    db.prepare("DELETE FROM service_settings WHERE slug = ?").bind(slug),
    db.prepare("DELETE FROM image_settings WHERE slot = ?").bind(`service-${slug}`),
  ]);
  await logActivity(db, staff.id, "service", `Deleted service “${row.name}”`);
  refreshCatalog();
  redirect("/admin/catalog?tab=services");
}

export async function savePriceGroupAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const group = findPriceSection(str(form, "group", 60));
  if (!group) return { error: "Unknown price list section." };

  const statements: D1PreparedStatement[] = [];
  for (const item of group.lines) {
    const key = item.key;
    const value = str(form, `price:${key}`, 40);
    if (!value) return { error: `Please enter a price for “${item.label}”.` };
    if (value === item.price) {
      statements.push(db.prepare("DELETE FROM price_list_settings WHERE item_key = ?").bind(key));
    } else {
      statements.push(
        db
          .prepare(
            `INSERT INTO price_list_settings (item_key, price, updated_at, updated_by) VALUES (?, ?, ?, ?)
             ON CONFLICT(item_key) DO UPDATE SET price = excluded.price, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
          )
          .bind(key, value, nowIso(), staff.id),
      );
    }
  }
  await db.batch(statements);
  await logActivity(db, staff.id, "price", `Price list “${group.title}” saved`, "/admin/catalog?tab=pricelist");
  refreshCatalog();
  return { message: `${group.title} saved.` };
}

/** Puts a built-in product/service back to the website's original settings. */
export async function resetCatalogItemAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const service = form.get("kind") === "service";
  const table = service ? "service_settings" : "product_settings";
  await db.prepare(`DELETE FROM ${table} WHERE slug = ? AND is_custom = 0`).bind(slug).run();
  await logActivity(db, staff.id, service ? "service" : "product", `Reset “${slug}” to the original settings`);
  refreshCatalog();
}

// ---------- Photos (phase 3) ----------

/** Puts a photo slot back to the original photo and removes the upload. */
export async function resetImageAction(form: FormData) {
  await requireStaff("owner");
  const db = requireDb();
  const staffMember = await requireStaff("owner");
  const slot = await findPhotoSlot(str(form, "slot", 80));
  if (!slot) return;
  const row = await db.prepare("SELECT r2_key FROM image_settings WHERE slot = ?").bind(slot.id).first<{ r2_key: string }>();
  await db.prepare("DELETE FROM image_settings WHERE slot = ?").bind(slot.id).run();
  if (row) {
    const stillUsed = await db.prepare("SELECT 1 FROM image_settings WHERE r2_key = ?").bind(row.r2_key).first();
    if (!stillUsed) {
      try {
        await getCloudflareContext().env.MEDIA?.delete(row.r2_key);
      } catch {
        // The database no longer points at it; a leftover file is harmless.
      }
    }
  }
  await logActivity(db, staffMember.id, "photo", `Restored the original photo: ${slot.label}`, "/admin/images");
  refreshCatalog();
}

/** Changes the description (alt text) of an uploaded photo. */
export async function saveImageAltAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("owner");
  const db = requireDb();
  const slot = await findPhotoSlot(str(form, "slot", 80));
  if (!slot) return { error: "Unknown photo slot." };
  await db.prepare("UPDATE image_settings SET alt = ?, updated_at = ? WHERE slot = ?").bind(str(form, "alt", 200) || null, nowIso(), slot.id).run();
  refreshCatalog();
  return { message: "Description saved." };
}

// ---------- Hair care guides (sent after an online consultation) ----------

export interface GuideLinkState {
  error?: string;
  link?: string;
  whatsapp?: string;
}

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return /^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(host) ? `${proto}://${host}` : "";
}

/** Creates a private guide link for a client (from a booking, or typed in). */
export async function sendGuidesAction(_prev: GuideLinkState, form: FormData): Promise<GuideLinkState> {
  const staff = await requireStaff();
  const db = requireDb();
  const bookingId = Number(form.get("bookingId")) || null;
  let clientName = str(form, "clientName", 120);
  let phone = str(form, "phone", 40);
  if (bookingId) {
    const b = await db.prepare("SELECT client_name, phone FROM bookings WHERE id = ?").bind(bookingId).first<{ client_name: string; phone: string }>();
    if (!b) return { error: "Unknown booking." };
    clientName = b.client_name;
    phone = b.phone;
  }
  if (clientName.length < 2) return { error: "Please enter the client's name." };

  const token = await createGuideGrant(db, { clientName, phone, bookingId, staffId: staff.id });
  await logActivity(db, staff.id, "guide", `Sent the hair care guides to ${clientName}`, bookingId ? `/admin/bookings/${bookingId}` : "/admin/guides");
  const link = `${process.env.SITE_URL?.trim().replace(/\/$/, "") || (await siteOrigin())}/guides/access/${token}`;
  const first = clientName.split(" ")[0];
  const message = `Hello ${first}, thank you for your consultation with Lovely Fobie Glam & Health Consult! Here are your 3 hair care guides (Healthy Hair Routine, 30-Day Healthy Hair Challenge and the Haircare Journal). This link is just for you: ${link}`;
  revalidatePath("/admin", "layout");
  return { link, whatsapp: phone ? whatsappLink(phone, message) : undefined };
}

export async function revokeGuideAction(form: FormData) {
  await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  if (Number.isInteger(id) && id > 0) {
    await revokeGuideGrant(db, id);
    const staff = await requireStaff();
    await logActivity(db, staff.id, "guide", `Turned off guide link #${id}`, "/admin/guides");
  }
  revalidatePath("/admin", "layout");
}

// ---------- Money received in the studio ----------

export async function recordStudioPaymentAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const bookingId = Number(form.get("bookingId")) || null;
  let clientName = str(form, "clientName", 120);
  let phone = str(form, "phone", 40);
  if (bookingId) {
    const b = await db.prepare("SELECT client_name, phone FROM bookings WHERE id = ?").bind(bookingId).first<{ client_name: string; phone: string }>();
    if (!b) return { error: "Unknown booking." };
    clientName = b.client_name;
    phone = b.phone;
  }
  if (clientName.length < 2) return { error: "Please enter the client's name." };
  const amount = parseGhsToPesewas(str(form, "amount", 20));
  if (amount === null || Number.isNaN(amount) || amount < 100) return { error: "Enter the amount received, e.g. 150." };
  const method = form.get("method");
  if (!isStudioMethod(method)) return { error: "Please choose how they paid." };
  const date = cleanDate(str(form, "date", 10)) || new Date().toISOString().slice(0, 10);
  const receivedAt = date === new Date().toISOString().slice(0, 10) ? nowIso() : `${date}T12:00:00.000Z`;

  await addStudioPayment(db, { bookingId, clientName, phone: phone || null, amountPesewas: amount, method, note: str(form, "note", 300), receivedAt, staffId: staff.id });
  await logActivity(
    db,
    staff.id,
    "payment",
    `Recorded GHS ${(amount / 100).toFixed(2)} (${STUDIO_METHOD_LABELS[method]}) from ${clientName}`,
    bookingId ? `/admin/bookings/${bookingId}` : "/admin/payments?view=studio",
  );
  revalidatePath("/admin", "layout");
  return { message: `GHS ${(amount / 100).toFixed(2)} recorded.` };
}

export async function deleteStudioPaymentAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const id = Number(form.get("id"));
  const row = await db.prepare("SELECT client_name, amount_pesewas FROM studio_payments WHERE id = ?").bind(id).first<{ client_name: string; amount_pesewas: number }>();
  if (!row) return;
  await db.prepare("DELETE FROM studio_payments WHERE id = ?").bind(id).run();
  await logActivity(db, staff.id, "payment", `Deleted a GHS ${(row.amount_pesewas / 100).toFixed(2)} studio payment from ${row.client_name}`, "/admin/payments?view=studio");
  revalidatePath("/admin", "layout");
}

function isStudioMethod(value: unknown): value is StudioMethod {
  return typeof value === "string" && (STUDIO_METHODS as readonly string[]).includes(value);
}

// ---------- Site content (announcement, contact, hours, policies, guides) ----------

async function saveSetting(db: D1Database, key: string, value: unknown, staffId: number) {
  await db
    .prepare(
      `INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    )
    .bind(key, JSON.stringify(value), nowIso(), staffId)
    .run();
}

const PHONE_OK = (v: string) => !v || v.replace(/\D/g, "").length >= 9;

export async function saveSiteContentAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const section = str(form, "section", 30);

  if (section === "announcement") {
    await saveSetting(db, "announcement", { show: form.get("show") === "on", text: str(form, "text", 140), buttonLabel: str(form, "buttonLabel", 30) }, staff.id);
  } else if (section === "contact") {
    const contact = {
      phoneDisplay: str(form, "phoneDisplay", 30),
      phone2Display: str(form, "phone2Display", 30),
      whatsapp: str(form, "whatsapp", 30),
      address: str(form, "address", 160),
      momoNumber: str(form, "momoNumber", 30),
      momoName: str(form, "momoName", 80),
      instagram: str(form, "instagram", 60).replace(/^@/, ""),
      facebook: str(form, "facebook", 60).replace(/^@/, ""),
      tiktok: str(form, "tiktok", 60).replace(/^@/, ""),
      googleReviewUrl: str(form, "googleReviewUrl", 300),
      googleProfileUrl: str(form, "googleProfileUrl", 300),
    };
    if (!PHONE_OK(contact.phoneDisplay) || !contact.phoneDisplay) return { error: "Please enter the main phone number." };
    if (!contact.whatsapp || !PHONE_OK(contact.whatsapp)) return { error: "Please enter the WhatsApp number bookings go to." };
    if (!PHONE_OK(contact.phone2Display)) return { error: "The second phone number looks incomplete." };
    if (contact.address.length < 5) return { error: "Please enter the studio address." };
    if (contact.googleReviewUrl && !/^https:\/\//.test(contact.googleReviewUrl)) return { error: "The Google review link should start with https://" };
    if (contact.googleProfileUrl && !/^https:\/\//.test(contact.googleProfileUrl)) return { error: "The Google profile link should start with https://" };
    await saveSetting(db, "contact", contact, staff.id);
  } else if (section === "hours") {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const hours = days.map((day) => {
      const closed = form.get(`closed:${day}`) === "on";
      return { day, closed, hours: closed ? "Closed" : str(form, `hours:${day}`, 40) || "9:00 AM – 8:00 PM" };
    });
    await saveSetting(db, "hours", hours, staff.id);
  } else if (section === "policies") {
    const policies = lines(form, "policies", 15, 220);
    if (!policies.length) return { error: "Please keep at least one policy." };
    await saveSetting(db, "policies", policies, staff.id);
  } else if (section === "guides") {
    const { ebooks } = await getCatalog();
    const value: Record<string, { title: string; blurb: string; inside: string[] }> = {};
    for (const b of ebooks) {
      const title = str(form, `title:${b.slug}`, 80);
      const blurb = str(form, `blurb:${b.slug}`, 400);
      if (title.length < 3 || blurb.length < 10) return { error: "Each guide needs a title and a short description." };
      value[b.slug] = { title, blurb, inside: lines(form, `inside:${b.slug}`, 6, 120) };
    }
    await saveSetting(db, "guides", value, staff.id);
  } else {
    return { error: "Unknown section." };
  }

  const labels: Record<string, string> = { announcement: "Announcement bar", contact: "Contact & payment details", hours: "Opening hours", policies: "Salon policies", guides: "Hair guide descriptions" };
  await logActivity(db, staff.id, "content", `${labels[section]} updated`, "/admin/content");
  refreshCatalog();
  return { message: `${labels[section]} saved. The website shows it now.` };
}

/* ------------------------------------------------------------------ */
/* Google reviews shown on the website (owner)                         */
/* ------------------------------------------------------------------ */

export async function saveReviewAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const id = Number(form.get("id")) || null;
  const author = str(form, "author", 80);
  const body = str(form, "body", 1200);
  const rating = Number(form.get("rating"));
  const date = str(form, "reviewDate", 10);
  const service = str(form, "service", 80) || null;
  const visible = form.get("visible") === "on" ? 1 : 0;
  const sort = Math.max(0, Math.min(999, Number(form.get("sortOrder")) || 0));
  if (author.length < 2) return { error: "Please enter the reviewer's name as it appears on Google." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Please choose the star rating (1 to 5)." };
  if (body.length < 5) return { error: "Please paste the review text." };
  if (date && !/^\d{4}-\d{2}(-\d{2})?$/.test(date)) return { error: "Please choose the month of the review." };
  if (id) {
    await db
      .prepare(
        "UPDATE reviews SET author = ?, rating = ?, body = ?, review_date = ?, service = ?, visible = ?, sort_order = ?, updated_at = ?, updated_by = ? WHERE id = ?",
      )
      .bind(author, rating, body, date || null, service, visible, sort, nowIso(), staff.id, id)
      .run();
  } else {
    await db
      .prepare(
        "INSERT INTO reviews (author, rating, body, review_date, service, visible, sort_order, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(author, rating, body, date || null, service, visible, sort, nowIso(), nowIso(), staff.id)
      .run();
  }
  await logActivity(db, staff.id, "content", `${id ? "Updated" : "Added"} the Google review by ${author}${visible ? "" : " (hidden)"}`);
  revalidatePath("/", "layout");
  return { message: id ? "Review saved." : "Review added to the website." };
}

export async function removeReviewAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const id = Number(form.get("id"));
  const row = await db.prepare("SELECT author FROM reviews WHERE id = ?").bind(id).first<{ author: string }>();
  if (!row) return;
  await db.prepare("DELETE FROM reviews WHERE id = ?").bind(id).run();
  await logActivity(db, staff.id, "content", `Removed the review by ${row.author}`);
  revalidatePath("/", "layout");
}

/** Owner check that SMS (Arkesel) works: sends one short test text. */
/** Staff approve the thank-you for a completed visit; only then is it sent (SMS + email). */
export async function sendThankYouAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id < 1) return { error: "Booking not found." };
  if (await overLimit(db, `thanks:${staff.id}`, 60, 3_600_000)) return { error: "Too many in a short time. Please wait a little." };
  const booking = await getBooking(db, id);
  if (!booking) return { error: "Booking not found." };
  if (booking.status !== "completed") return { error: "Mark the visit completed first." };
  const { settings } = await getCatalog();
  await notifyBooking(db, booking, "thank_you", settings.contact);
  await logActivity(db, staff.id, "booking", `Approved the thank-you message to ${booking.client_name}`, `/admin/bookings/${id}`);
  revalidatePath("/admin", "layout");
  const sent = await db
    .prepare("SELECT COUNT(*) AS n FROM notifications WHERE booking_id = ? AND kind = 'thank_you' AND status = 'sent'")
    .bind(id)
    .first<{ n: number }>();
  return sent?.n ? { message: "Thank-you sent." } : { error: "It could not be sent. The reason is shown under Messages on the booking." };
}

/** Tries again the booking messages that failed (e.g. while the SMS balance was empty). */
export async function resendMessagesAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id < 1) return { error: "Booking not found." };
  if (await overLimit(db, `resend:${staff.id}`, 30, 3_600_000)) return { error: "Too many tries. Please wait a little." };
  const booking = await getBooking(db, id);
  if (!booking) return { error: "Booking not found." };
  const { settings } = await getCatalog();
  const start = appointmentStart(booking.preferred_date, booking.preferred_time);
  const past = !!start && start.getTime() < Date.now();
  const active = booking.status === "confirmed" && !past;
  let tried = 0;
  for (const kind of await unsentKinds(db, id)) {
    // No "see you in an hour" after the visit, or confirmation of a cancelled one.
    if (kind === "thank_you" ? booking.status !== "completed" : !active) continue;
    tried++;
    const paid =
      kind === "confirmation"
        ? await db.prepare("SELECT reference FROM payments WHERE booking_id = ? AND kind = 'deposit' AND status = 'paid' LIMIT 1").bind(id).first<{ reference: string }>()
        : null;
    // Goes through the payment step so a consultation gets its private link again.
    if (paid) await afterBookingPaid(db, paid.reference);
    else {
      const token = await ensureManageToken(db, id);
      await notifyBooking(db, booking, kind, settings.contact, { manageUrl: token ? manageUrl(token) : undefined });
    }
  }
  revalidatePath(`/admin/bookings/${id}`);
  if (!tried) return { error: "Nothing to resend: these messages no longer apply to this booking." };
  await logActivity(db, staff.id, "booking", `Resent messages to ${booking.client_name}`, `/admin/bookings/${id}`);
  const left = await unsentKinds(db, id);
  return left.length ? { error: "Some messages still could not be sent. The reason is shown next to each one." } : { message: "Done. The result is shown next to each message." };
}

export async function sendTestSmsAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const phone = str(form, "phone", 30);
  if (phone.replace(/\D/g, "").length < 9) return { error: "Enter the phone number to send the test to." };
  if (await overLimit(db, `test-sms:${staff.id}`, 5, 3_600_000)) return { error: "That's 5 tests this hour. Please wait a little." };
  const result = await sendSms(phone, "Lovely Fobie test: SMS messages from the website are working.");
  await logActivity(db, staff.id, "team", `Sent a test SMS (${result.status})`);
  if (result.status === "sent") return { message: "Test SMS sent. It should arrive within a minute, from LovelyFobie." };
  if (result.status === "skipped") return { error: "SMS is not set up: the Arkesel key is missing on Cloudflare." };
  return { error: `Arkesel did not send it: ${result.detail ?? "unknown error"}. Check the key and that the sender ID LovelyFobie is approved.` };
}

/* ------------------------------------------------------------------ */
/* The client's private booking link                                   */
/* ------------------------------------------------------------------ */

/** Makes a new private link (the old one stops working). */
export async function newClientLinkAction(form: FormData) {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id < 1) return;
  const token = await replaceManageToken(db, id);
  if (!token) return;
  await recordChange(db, { bookingId: id, actor: "staff", staffId: staff.id, summary: "Studio made a new client link (the old link no longer works)" });
  await logActivity(db, staff.id, "booking", `New client link for booking #${id}`, `/admin/bookings/${id}`);
  revalidatePath(`/admin/bookings/${id}`);
}

/** Closes or reopens client changes on a booking. */
export async function setClientChangesAction(form: FormData) {
  const staff = await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id < 1) return;
  const close = form.get("close") === "1";
  if (!(await setEditClosed(db, id, close, staff.id))) return;
  await logActivity(db, staff.id, "booking", `Client changes ${close ? "closed" : "reopened"} for booking #${id}`, `/admin/bookings/${id}`);
  revalidatePath(`/admin/bookings/${id}`);
}

/** Approves (shows) or hides a review a client left on the website. */
export async function setReviewVisibleAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const id = Number(form.get("id"));
  const visible = form.get("visible") === "1" ? 1 : 0;
  const row = await db.prepare("SELECT author, booking_id FROM reviews WHERE id = ?").bind(id).first<{ author: string; booking_id: number | null }>();
  if (!row) return;
  await db.prepare("UPDATE reviews SET visible = ?, updated_at = ?, updated_by = ? WHERE id = ?").bind(visible, nowIso(), staff.id, id).run();
  await logActivity(db, staff.id, "content", `${visible ? "Approved" : "Hid"} the client review by ${row.author}`, "/admin/reviews");
  if (row.booking_id) {
    await recordChange(db, { bookingId: row.booking_id, actor: "staff", staffId: staff.id, summary: visible ? "Studio approved the client's review for the website" : "Studio hid the client's review" });
  }
  revalidatePath("/", "layout");
}
