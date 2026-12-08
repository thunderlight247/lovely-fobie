import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { mediaUrl } from "@/lib/image-slots";
import { findPhotoSlot } from "@/lib/server/catalog";
import { currentStaff } from "@/lib/server/auth";
import { getDb, nowIso } from "@/lib/server/db";
import { cleanText } from "@/lib/server/records";
import { logActivity } from "@/lib/server/studio-records";

/**
 * POST /admin/media (owner only): multipart { slot, alt, file }.
 * Stores the photo in R2 and points the slot at it. The browser has already
 * resized it (see components/admin/image-uploader.tsx).
 */

const MAX_BYTES = 12 * 1024 * 1024;

function sniff(bytes: Uint8Array): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", type: "image/png" };
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") || request.headers.get("host"));
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Bad origin." }, { status: 403 });
  const staff = await currentStaff();
  if (!staff || staff.role !== "owner") return NextResponse.json({ error: "Only the owner can change photos." }, { status: 403 });

  const db = getDb();
  let bucket: R2Bucket | undefined;
  try {
    bucket = getCloudflareContext().env.MEDIA;
  } catch {
    bucket = undefined;
  }
  if (!db || !bucket) return NextResponse.json({ error: "Photo storage is not connected." }, { status: 503 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload could not be read." }, { status: 400 });
  }
  const slot = await findPhotoSlot(cleanText(form.get("slot"), 80));
  if (!slot) return NextResponse.json({ error: "Unknown photo slot." }, { status: 400 });
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: "Please choose a photo." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That photo is too large (12 MB max)." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return NextResponse.json({ error: "Please upload a JPEG, PNG or WebP photo." }, { status: 415 });

  const width = Number(form.get("width")) || null;
  const height = Number(form.get("height")) || null;
  const alt = cleanText(form.get("alt"), 200);

  // Content-addressed key: same photo → same key; new photo → new URL (no stale caches).
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hash = Array.from(digest.subarray(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
  const key = `img/${slot.id}-${hash}.${kind.ext}`;
  await bucket.put(key, bytes, { httpMetadata: { contentType: kind.type, cacheControl: "public, max-age=31536000, immutable" } });

  const previous = await db.prepare("SELECT r2_key FROM image_settings WHERE slot = ?").bind(slot.id).first<{ r2_key: string }>();
  await db
    .prepare(
      `INSERT INTO image_settings (slot, r2_key, alt, width, height, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(slot) DO UPDATE SET r2_key = excluded.r2_key, alt = excluded.alt, width = excluded.width,
         height = excluded.height, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    )
    .bind(slot.id, key, alt || null, width, height, nowIso(), staff.id)
    .run();

  if (previous && previous.r2_key !== key) {
    const stillUsed = await db.prepare("SELECT 1 FROM image_settings WHERE r2_key = ?").bind(previous.r2_key).first();
    if (!stillUsed) await bucket.delete(previous.r2_key).catch(() => {});
  }

  await logActivity(db, staff.id, "photo", `New photo: ${slot.label}`, "/admin/images");
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, src: mediaUrl(key) });
}
