import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { mediaUrl } from "@/lib/image-slots";
import { currentStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { getDb, nowIso } from "@/lib/server/db";
import { MAX_BYTES, MAX_SIDE, dimensions, sniff } from "@/lib/server/photo-file";
import { MAX_PRODUCT_PHOTOS } from "@/lib/server/photo-library";
import { cleanText } from "@/lib/server/records";
import { sameOrigin } from "@/lib/server/request-guard";
import { logActivity } from "@/lib/server/studio-records";

/**
 * POST /admin/media/library (owner only): adds one new photo to the work
 * gallery or to a product's extra photos.
 *   multipart { kind: "gallery", category?: id, alt, file }
 *   multipart { kind: "product", product: slug, alt, file }
 * The browser has already resized it (see components/admin/photo-adder.tsx).
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Bad origin." }, { status: 403 });
  const staff = await currentStaff();
  if (!staff || staff.role !== "owner") return NextResponse.json({ error: "Only the owner can add photos." }, { status: 403 });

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

  const kind = cleanText(form.get("kind"), 20);
  let product: { slug: string; name: string } | null = null;
  let categoryId: number | null = null;
  let label: string;
  if (kind === "product") {
    const slug = cleanText(form.get("product"), 80);
    const found = (await getCatalog()).allProducts.find((p) => p.slug === slug);
    if (!found) return NextResponse.json({ error: "Unknown product." }, { status: 400 });
    product = { slug: found.slug, name: found.name };
    const count = await db
      .prepare("SELECT COUNT(*) AS n FROM library_photos WHERE kind = 'product' AND product = ?")
      .bind(found.slug)
      .first<{ n: number }>();
    if ((count?.n ?? 0) >= MAX_PRODUCT_PHOTOS) {
      return NextResponse.json({ error: `A product can have ${MAX_PRODUCT_PHOTOS} extra photos. Delete one to add another.` }, { status: 400 });
    }
    label = `Extra photo for ${found.name}`;
  } else if (kind === "gallery") {
    const raw = cleanText(form.get("category"), 12);
    if (raw) {
      const row = await db.prepare("SELECT id, name FROM gallery_categories WHERE id = ?").bind(Number(raw)).first<{ id: number; name: string }>();
      if (!row) return NextResponse.json({ error: "That category no longer exists. Please refresh the page." }, { status: 400 });
      categoryId = row.id;
      label = `New gallery photo in ${row.name}`;
    } else {
      label = "New gallery photo";
    }
  } else {
    return NextResponse.json({ error: "Unknown photo type." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: "Please choose a photo." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That photo is too large (8 MB max)." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return NextResponse.json({ error: "Please upload a JPEG, PNG or WebP photo." }, { status: 415 });
  const size = dimensions(bytes, type.ext);
  if (!size || size.w < 16 || size.h < 16 || size.w > MAX_SIDE || size.h > MAX_SIDE) {
    return NextResponse.json({ error: "That file is not a usable photo (it may be damaged, or larger than 8000 pixels)." }, { status: 415 });
  }
  const alt = cleanText(form.get("alt"), 200);

  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hash = Array.from(digest.subarray(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
  // Keys stay short (the /media route accepts up to 120 characters after img/).
  const key = product ? `img/px-${product.slug.slice(0, 60)}-${hash}.${type.ext}` : `img/gallery-${hash}.${type.ext}`;

  try {
    await bucket.put(key, bytes, { httpMetadata: { contentType: type.type, cacheControl: "public, max-age=31536000, immutable" } });
  } catch (error) {
    console.error("R2 put failed for a library photo.", error);
    return NextResponse.json({ error: "The photo could not be stored (Cloudflare storage error). Please try again later." }, { status: 502 });
  }

  const result = await db
    .prepare(
      `INSERT INTO library_photos (kind, product, category_id, r2_key, alt, width, height, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(kind, product?.slug ?? null, categoryId, key, alt || null, size.w, size.h, nowIso(), staff.id)
    .run();

  await logActivity(db, staff.id, "photo", label, product ? `/admin/catalog/products/${product.slug}` : "/admin/gallery");
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, id: result.meta.last_row_id, src: mediaUrl(key) });
}
