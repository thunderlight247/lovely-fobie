"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { FormState } from "./actions";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { cleanText } from "@/lib/server/records";
import { logActivity } from "@/lib/server/studio-records";
import { checkSpot, freeSpot, keyUnused } from "@/lib/server/video-admin";
import { createVideoShare, revokeVideoShare } from "@/lib/server/video-shares";
import { getVideos } from "@/lib/server/videos";
import { whatsappLink } from "@/lib/admin-format";
import { PRIVATE_VIDEO_KEY } from "@/lib/video-spots";

/** Studio Desk videos (migration 0013). Uploading and placing: owner only. Sending to a client: any staff. */

function requireDb(): D1Database {
  const db = getDb();
  if (!db) throw new Error("The dashboard database is not connected.");
  return db;
}

function videoId(form: FormData): number {
  const n = Number(cleanText(form.get("id"), 12));
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/** Changes where a video shows, and its title. */
export async function updateVideoAction(_prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const id = videoId(form);
  const row = id ? await db.prepare("SELECT r2_key FROM site_videos WHERE id = ?").bind(id).first<{ r2_key: string }>() : null;
  if (!row) return { error: "That video no longer exists. Please refresh the page." };
  const isPrivate = PRIVATE_VIDEO_KEY.test(row.r2_key);
  const choice = await checkSpot(db, cleanText(form.get("spot"), 120), cleanText(form.get("category"), 12), isPrivate);
  if ("error" in choice) return choice;
  const title = cleanText(form.get("title"), 120);

  const statements = [
    db.prepare("UPDATE site_videos SET spot = ?, category_id = ?, title = ? WHERE id = ?").bind(choice.spot, choice.categoryId, title || null, id),
  ];
  const free = freeSpot(db, choice.spot, id);
  if (free) statements.unshift(free);
  await db.batch(statements);

  await logActivity(db, staff.id, "photo", `Video${title ? ` “${title}”` : ""} now: ${choice.where}`, "/admin/videos");
  revalidatePath("/", "layout");
  if (isPrivate) return { message: "Saved." };
  return { message: choice.spot ? `Saved. It now shows on the ${choice.where}.` : "Saved. It is not shown on the site." };
}

/** Deletes a video and its poster (files too, when nothing else uses them). */
export async function deleteVideoAction(form: FormData) {
  const staff = await requireStaff("owner");
  const db = requireDb();
  const id = videoId(form);
  if (!id) return;
  const row = await db
    .prepare("SELECT r2_key, poster_key, title FROM site_videos WHERE id = ?")
    .bind(id)
    .first<{ r2_key: string; poster_key: string | null; title: string | null }>();
  if (!row) return;
  await db.prepare("DELETE FROM site_videos WHERE id = ?").bind(id).run();

  let bucket: R2Bucket | undefined;
  try {
    bucket = getCloudflareContext().env.MEDIA;
  } catch {
    bucket = undefined;
  }
  if (bucket) {
    for (const key of [row.r2_key, row.poster_key]) {
      if (key && (await keyUnused(db, key))) await bucket.delete(key).catch((e) => console.error("R2 delete failed.", e));
    }
  }
  await logActivity(db, staff.id, "photo", `Deleted the video${row.title ? ` “${row.title}”` : ""}`, "/admin/videos");
  revalidatePath("/", "layout");
}

// ---------- Sending private consultation videos to a client ----------

export interface VideoShareState {
  error?: string;
  link?: string;
  whatsapp?: string;
  sms?: string;
  until?: string;
}

async function siteOrigin(): Promise<string> {
  const configured = process.env.SITE_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return /^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(host) ? `${proto}://${host}` : "";
}

/** Makes a 30-day private link to the ticked consultation videos for a booking's client. */
export async function sendVideosAction(_prev: VideoShareState, form: FormData): Promise<VideoShareState> {
  const staff = await requireStaff();
  const db = requireDb();
  const bookingId = Number(cleanText(form.get("bookingId"), 12));
  const booking = Number.isInteger(bookingId) && bookingId > 0
    ? await db.prepare("SELECT client_name, phone FROM bookings WHERE id = ?").bind(bookingId).first<{ client_name: string; phone: string | null }>()
    : null;
  if (!booking) return { error: "Unknown booking." };

  const wanted = [...new Set(form.getAll("video").map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
  if (!wanted.length) return { error: "Please tick at least one video." };
  const available = (await getVideos()).filter((v) => v.isPrivate && wanted.includes(v.id));
  if (available.length !== wanted.length) return { error: "One of those videos was deleted. Please refresh the page." };

  const { token, expiresAt } = await createVideoShare(db, {
    bookingId,
    clientName: booking.client_name,
    phone: booking.phone,
    videoIds: available.map((v) => v.id),
    staffId: staff.id,
  });
  const count = available.length;
  await logActivity(db, staff.id, "guide", `Sent ${count} consultation video${count === 1 ? "" : "s"} to ${booking.client_name}`, `/admin/bookings/${bookingId}`);

  const link = `${await siteOrigin()}/watch/${token}`;
  const until = new Date(expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Africa/Accra" });
  const first = booking.client_name.split(" ")[0];
  const message = `Hello ${first}, here ${count === 1 ? "is your consultation video" : "are your consultation videos"} from Lovely Fobie Glam & Health Consult. This link is just for you and works until ${until}: ${link}`;
  revalidatePath("/admin", "layout");
  return {
    link,
    until,
    whatsapp: booking.phone ? whatsappLink(booking.phone, message) : undefined,
    sms: booking.phone ? `sms:${booking.phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(message)}` : undefined,
  };
}

export async function revokeVideoShareAction(form: FormData) {
  const staff = await requireStaff();
  const db = requireDb();
  const id = videoId(form);
  if (!id) return;
  await revokeVideoShare(db, id);
  await logActivity(db, staff.id, "guide", `Turned off consultation video link #${id}`, "/admin/bookings");
  revalidatePath("/admin", "layout");
}
