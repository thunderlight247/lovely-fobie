"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { TREATMENTS } from "@/lib/site";
import { PRODUCTS } from "@/lib/products";
import { findPriceSection } from "@/lib/price-sections";
import { findImageSlot } from "@/lib/image-slots";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createGuideGrant, revokeGuideGrant } from "@/lib/server/guides";
import { whatsappLink } from "@/lib/admin-format";
import { isBookingStatus } from "@/lib/admin-labels";
import { getDb, nowIso } from "@/lib/server/db";
import { MIN_PASSWORD_LENGTH, requireStaff, setPassword, signIn, signOut, type Role } from "@/lib/server/auth";
import { hashPassword, temporaryPassword, verifyPassword } from "@/lib/server/crypto";
import { cleanDate, cleanText, createBooking, updateBooking } from "@/lib/server/records";

export interface FormState {
  error?: string;
  message?: string;
  /** Shown once, e.g. a new staff member's temporary password */
  secret?: string;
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
  redirect(result.staff.mustChangePassword ? "/admin/welcome" : "/admin");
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
    fields.preferredDate = date;
  }
  if (form.has("preferredTime")) fields.preferredTime = str(form, "preferredTime", 20);

  await updateBooking(db, id, staff.id, fields);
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
  revalidatePath("/admin", "layout");
}

export async function createBookingAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const clientName = str(form, "clientName", 120);
  const phone = str(form, "phone", 40);
  const serviceSlug = str(form, "service", 80);
  const treatment = TREATMENTS.find((t) => t.slug === serviceSlug);
  const otherService = str(form, "otherService", 120);
  const serviceName = treatment?.name ?? otherService;
  if (clientName.length < 2) return { error: "Please enter the client's name." };
  if (!/\d{6,}/.test(phone.replace(/\D/g, ""))) return { error: "Please enter a phone number." };
  if (!serviceName) return { error: "Please choose a service (or type one under Other)." };
  const rawDate = str(form, "preferredDate", 10);
  if (rawDate && !cleanDate(rawDate)) return { error: "Please pick a valid date." };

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
    revalidatePath("/admin/team");
    return { message: `${target.name} ${active ? "can sign in again" : "can no longer sign in"}.` };
  }

  if (intent === "role") {
    const role = parseRole(form.get("role"));
    if (!role) return { error: "Unknown role." };
    await db.prepare("UPDATE staff SET role = ? WHERE id = ?").bind(role, id).run();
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

export async function saveProductAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const product = PRODUCTS.find((p) => p.slug === slug);
  if (!product) return { error: "Unknown product." };
  const inStock = form.get("inStock") === "on" ? 1 : 0;

  const existing = await db
    .prepare("SELECT price_pesewas, description FROM product_settings WHERE slug = ?")
    .bind(slug)
    .first<{ price_pesewas: number | null; description: string | null }>();

  // Front desk may only change stock; keep whatever price/description is set.
  let pricePesewas = existing ? existing.price_pesewas : product.price === undefined ? null : Math.round(product.price * 100);
  let description = existing?.description ?? null;
  if (staff.role === "owner") {
    const parsed = parseGhsToPesewas(str(form, "price", 20));
    if (Number.isNaN(parsed)) return { error: "Enter the price as a number, e.g. 120 or 85.50 (leave empty for WhatsApp only)." };
    if (parsed !== null && parsed < 100) return { error: "The lowest online price is GHS 1.00." };
    pricePesewas = parsed;
    const text = str(form, "description", 400);
    if (text.length < 10) return { error: "Please keep a short description (at least a few words)." };
    description = text === product.description ? null : text;
  }

  await db
    .prepare(
      `INSERT INTO product_settings (slug, price_pesewas, in_stock, description, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(slug) DO UPDATE SET price_pesewas = excluded.price_pesewas, in_stock = excluded.in_stock,
         description = excluded.description, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    )
    .bind(slug, pricePesewas, inStock, description, nowIso(), staff.id)
    .run();
  refreshCatalog();
  const priceText = pricePesewas === null ? "WhatsApp only" : `GHS ${(pricePesewas / 100).toFixed(2)} online`;
  return { message: `Saved: ${priceText}, ${inStock ? "in stock" : "out of stock"}.` };
}

export async function saveServiceAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const treatment = TREATMENTS.find((t) => t.slug === slug);
  if (!treatment) return { error: "Unknown service." };
  const priceGuide = str(form, "priceGuide", 120);
  if (priceGuide.length < 2) return { error: "Please enter the price text clients will see." };
  const deposit = Number(str(form, "deposit", 6));
  if (!Number.isInteger(deposit) || deposit < 1 || deposit > 5000) return { error: "The deposit must be a whole number of cedis between 1 and 5000." };

  if (priceGuide === treatment.priceGuide && deposit === treatment.depositAmount) {
    await db.prepare("DELETE FROM service_settings WHERE slug = ?").bind(slug).run();
  } else {
    await db
      .prepare(
        `INSERT INTO service_settings (slug, price_guide, deposit_ghs, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET price_guide = excluded.price_guide, deposit_ghs = excluded.deposit_ghs,
           updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      )
      .bind(slug, priceGuide, deposit, nowIso(), staff.id)
      .run();
  }
  refreshCatalog();
  return { message: `Saved. Online deposit is now GHS ${deposit}.` };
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
  refreshCatalog();
  return { message: `${group.title} saved.` };
}

/** Puts one product/service back to the website's original settings. */
export async function resetCatalogItemAction(form: FormData) {
  await requireStaff("owner");
  const db = requireDb();
  const slug = str(form, "slug", 80);
  const table = form.get("kind") === "service" ? "service_settings" : "product_settings";
  await db.prepare(`DELETE FROM ${table} WHERE slug = ?`).bind(slug).run();
  refreshCatalog();
}

// ---------- Photos (phase 3) ----------

/** Puts a photo slot back to the original photo and removes the upload. */
export async function resetImageAction(form: FormData) {
  await requireStaff("owner");
  const db = requireDb();
  const slot = findImageSlot(str(form, "slot", 80));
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
  refreshCatalog();
}

/** Changes the description (alt text) of an uploaded photo. */
export async function saveImageAltAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("owner");
  const db = requireDb();
  const slot = findImageSlot(str(form, "slot", 80));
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
  const link = `${await siteOrigin()}/guides/access/${token}`;
  const first = clientName.split(" ")[0];
  const message = `Hello ${first}, thank you for your consultation with Lovely Fobie Glam & Health Consult! Here are your 3 hair care guides (Healthy Hair Routine, 30-Day Healthy Hair Challenge and the Haircare Journal). This link is just for you: ${link}`;
  revalidatePath("/admin", "layout");
  return { link, whatsapp: phone ? whatsappLink(phone, message) : undefined };
}

export async function revokeGuideAction(form: FormData) {
  await requireStaff();
  const db = requireDb();
  const id = Number(form.get("id"));
  if (Number.isInteger(id) && id > 0) await revokeGuideGrant(db, id);
  revalidatePath("/admin", "layout");
}
