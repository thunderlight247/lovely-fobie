import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { currentStaff } from "@/lib/server/auth";
import { getDb, nowIso } from "@/lib/server/db";
import { MAX_BYTES, MAX_SIDE, dimensions, sniff } from "@/lib/server/photo-file";
import { cleanText } from "@/lib/server/records";
import { sameOrigin } from "@/lib/server/request-guard";
import { logActivity } from "@/lib/server/studio-records";
import { checkSpot, freeSpot } from "@/lib/server/video-admin";
import { MAX_VIDEO_BYTES, PRIVATE_VIDEO_KEY, VIDEO_KEY_PATTERN, VIDEO_PART_BYTES, VIDEO_TYPES } from "@/lib/video-spots";

/**
 * Studio Desk video upload (owner only), in 10 MB pieces so a phone video of
 * up to 200 MB fits under Cloudflare's request size limit:
 *   POST ?step=start   JSON { name, type, size, private } → { key, uploadId, partSize }
 *     private: a consultation video, stored under pvid/ (never served at /media)
 *   PUT  ?step=part&key&uploadId&part=N   raw bytes      → { part, etag }
 *   POST ?step=finish  form { key, uploadId, parts, title, spot, category, width, height, poster? }
 *   POST ?step=abort   JSON { key, uploadId }
 * The browser makes the poster from a frame (components/admin/video-adder.tsx).
 */

type Ctx = { db: D1Database; bucket: R2Bucket; staffId: number };

async function guard(request: Request): Promise<Ctx | NextResponse> {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Bad origin." }, { status: 403 });
  const staff = await currentStaff();
  if (!staff || staff.role !== "owner") return NextResponse.json({ error: "Only the owner can add videos." }, { status: 403 });
  const db = getDb();
  let bucket: R2Bucket | undefined;
  try {
    bucket = getCloudflareContext().env.MEDIA;
  } catch {
    bucket = undefined;
  }
  if (!db || !bucket) return NextResponse.json({ error: "Video storage is not connected." }, { status: 503 });
  return { db, bucket, staffId: staff.id };
}

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

function slugName(name: string): string {
  const base = name.replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return (base || "video").slice(0, 40);
}

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** MP4/MOV have "ftyp" at byte 4; WebM starts with the EBML header. */
function looksLikeVideo(bytes: Uint8Array, ext: string): boolean {
  if (ext === "webm") return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}

function upload(bucket: R2Bucket, key: string, uploadId: string): R2MultipartUpload | null {
  if (!VIDEO_KEY_PATTERN.test(key) || !/^[A-Za-z0-9._~=+/-]{1,1024}$/.test(uploadId)) return null;
  return bucket.resumeMultipartUpload(key, uploadId);
}

export async function POST(request: Request) {
  const ctx = await guard(request);
  if (ctx instanceof NextResponse) return ctx;
  const step = new URL(request.url).searchParams.get("step");
  if (step === "start") return start(request, ctx);
  if (step === "finish") return finish(request, ctx);
  if (step === "abort") return abort(request, ctx);
  return fail("Unknown step.");
}

export async function PUT(request: Request) {
  const ctx = await guard(request);
  if (ctx instanceof NextResponse) return ctx;
  const url = new URL(request.url);
  const part = Number(url.searchParams.get("part"));
  const maxParts = Math.ceil(MAX_VIDEO_BYTES / VIDEO_PART_BYTES);
  if (!Number.isInteger(part) || part < 1 || part > maxParts) return fail("Bad piece number.");
  const key = url.searchParams.get("key") ?? "";
  const up = upload(ctx.bucket, key, url.searchParams.get("uploadId") ?? "");
  if (!up) return fail("Unknown upload.");

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length === 0 || bytes.length > VIDEO_PART_BYTES) return fail("Bad piece size.", 413);
  if (part === 1 && !looksLikeVideo(bytes, key.split(".").pop() ?? "")) {
    await up.abort().catch(() => {});
    return fail("That file is not an MP4, MOV or WebM video.", 415);
  }
  try {
    const done = await up.uploadPart(part, bytes);
    return NextResponse.json({ part: done.partNumber, etag: done.etag });
  } catch (error) {
    console.error("R2 uploadPart failed.", error);
    return fail("Part of the video could not be stored (Cloudflare storage error). Please try again.", 502);
  }
}

async function start(request: Request, { bucket }: Ctx) {
  let body: { name?: unknown; type?: unknown; size?: unknown; private?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail("Upload could not be read.");
  }
  const type = VIDEO_TYPES[cleanText(body.type, 40)];
  if (!type) return fail("Please upload an MP4, MOV or WebM video.", 415);
  const size = Number(body.size);
  if (!Number.isFinite(size) || size <= 0) return fail("Please choose a video.");
  if (size > MAX_VIDEO_BYTES) return fail("That video is too large (200 MB max). Please trim it or send a shorter clip.", 413);

  const key = `${body.private === true ? "pvid" : "vid"}/${slugName(cleanText(body.name, 120))}-${randomHex(8)}.${type.ext}`;
  try {
    const up = await bucket.createMultipartUpload(key, {
      httpMetadata: { contentType: type.serveAs, cacheControl: "public, max-age=31536000, immutable" },
    });
    return NextResponse.json({ key, uploadId: up.uploadId, partSize: VIDEO_PART_BYTES });
  } catch (error) {
    console.error("R2 createMultipartUpload failed.", error);
    return fail("The video could not be stored (Cloudflare storage error). Please try again later.", 502);
  }
}

async function abort(request: Request, { bucket }: Ctx) {
  let body: { key?: unknown; uploadId?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail("Upload could not be read.");
  }
  const up = upload(bucket, cleanText(body.key, 200), cleanText(body.uploadId, 1024));
  if (up) await up.abort().catch(() => {});
  return NextResponse.json({ ok: true });
}

async function finish(request: Request, { db, bucket, staffId }: Ctx) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Upload could not be read.");
  }
  const key = cleanText(form.get("key"), 200);
  const up = upload(bucket, key, cleanText(form.get("uploadId"), 1024));
  if (!up) return fail("Unknown upload.");

  let parts: R2UploadedPart[];
  try {
    const raw = JSON.parse(String(form.get("parts") ?? "[]")) as { part: number; etag: string }[];
    parts = raw.map((p) => ({ partNumber: Number(p.part), etag: String(p.etag) }));
    if (!parts.length || parts.some((p) => !Number.isInteger(p.partNumber) || !p.etag)) throw new Error("bad parts");
  } catch {
    return fail("Upload could not be read.");
  }

  const isPrivate = PRIVATE_VIDEO_KEY.test(key);
  const choice = await checkSpot(db, cleanText(form.get("spot"), 120), cleanText(form.get("category"), 12), isPrivate);
  if ("error" in choice) return fail(choice.error);

  let object: R2Object;
  try {
    object = await up.complete(parts);
  } catch (error) {
    console.error("R2 complete failed.", error);
    return fail("The video could not be put together. Please try uploading it again.", 502);
  }
  if (object.size > MAX_VIDEO_BYTES) {
    await bucket.delete(key).catch(() => {});
    return fail("That video is too large (200 MB max).", 413);
  }

  // Poster: a frame the browser grabbed. Optional; checked like any photo.
  let posterKey: string | null = null;
  const poster = form.get("poster");
  if (poster instanceof Blob && poster.size > 0 && poster.size <= MAX_BYTES) {
    const bytes = new Uint8Array(await poster.arrayBuffer());
    const type = sniff(bytes);
    const size = type ? dimensions(bytes, type.ext) : null;
    if (type && size && size.w >= 16 && size.h >= 16 && size.w <= MAX_SIDE && size.h <= MAX_SIDE) {
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const hash = Array.from(digest.subarray(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
      const candidate = isPrivate ? `pvid/poster-${hash}.${type.ext}` : `img/vposter-${hash}.${type.ext}`;
      try {
        await bucket.put(candidate, bytes, {
          httpMetadata: { contentType: type.type, cacheControl: "public, max-age=31536000, immutable" },
        });
        posterKey = candidate;
      } catch (error) {
        console.error("R2 put failed for a video poster.", error);
      }
    }
  }

  const title = cleanText(form.get("title"), 120);
  const dim = (name: string) => {
    const n = Math.round(Number(form.get(name)));
    return Number.isFinite(n) && n > 0 && n <= 10000 ? n : null;
  };
  const result = await db
    .prepare(
      `INSERT INTO site_videos (r2_key, poster_key, title, spot, category_id, size, width, height, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(key, posterKey, title || null, choice.spot, choice.categoryId, object.size, dim("width"), dim("height"), nowIso(), staffId)
    .run();
  const id = Number(result.meta.last_row_id);
  const free = freeSpot(db, choice.spot, id);
  if (free) await free.run();

  await logActivity(db, staffId, "photo", `New video${title ? ` “${title}”` : ""}: ${choice.where}`, "/admin/videos");
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, id, where: choice.where });
}
