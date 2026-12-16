import { getCloudflareContext } from "@opennextjs/cloudflare";
import { VIDEO_KEY_PATTERN } from "@/lib/video-spots";

/**
 * Photos uploaded from the Studio Desk, stored in R2.
 *   /media/img/<name>.webp            → the stored file
 *   /media/img/<name>.webp?w=640&q=75 → resized by Cloudflare Images
 *   /media/vid/<name>.mp4             → an uploaded video, with byte ranges
 *                                       (Safari and iPhones need them to play)
 * Keys contain a content hash or random part, so responses can be cached forever.
 */

const KEY_PATTERN = /^img\/[a-z0-9-]{1,120}\.(webp|png|jpg)$/;
// Same widths next/image asks for (deviceSizes + imageSizes).
const WIDTHS = new Set([16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840]);
const CACHE = "public, max-age=31536000, immutable";

export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const isVideo = VIDEO_KEY_PATTERN.test(key);
  if (!isVideo && !KEY_PATTERN.test(key)) return new Response("Not found", { status: 404 });

  let env: CloudflareEnv;
  try {
    env = getCloudflareContext().env;
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!env.MEDIA) return new Response("Not found", { status: 404 });
  if (isVideo) return video(env.MEDIA, key, request.headers.get("range"));

  const object = await env.MEDIA.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const contentType = object.httpMetadata?.contentType ?? "image/webp";

  const url = new URL(request.url);
  const width = Number(url.searchParams.get("w"));
  const quality = Math.min(100, Math.max(30, Number(url.searchParams.get("q")) || 75));

  if (WIDTHS.has(width) && env.IMAGES) {
    try {
      const accept = request.headers.get("accept") ?? "";
      const format = accept.includes("image/avif") ? "image/avif" : "image/webp";
      const result = await env.IMAGES.input(object.body)
        .transform({ width, fit: "scale-down" })
        .output({ format, quality });
      const response = result.response();
      return new Response(response.body, {
        headers: { "Content-Type": result.contentType(), "Cache-Control": CACHE, Vary: "Accept" },
      });
    } catch (error) {
      // Fall back to the original file below (a new GET: the body stream was used).
      console.error("Image resize failed; serving the original.", error);
      const again = await env.MEDIA.get(key);
      if (!again) return new Response("Not found", { status: 404 });
      return new Response(again.body, { headers: { "Content-Type": contentType, "Cache-Control": CACHE } });
    }
  }

  return new Response(object.body, { headers: { "Content-Type": contentType, "Cache-Control": CACHE } });
}

/** Reads "bytes=start-end", "bytes=start-" or "bytes=-suffix" (one range only). */
function parseRange(header: string | null): { start?: number; end?: number; suffix?: number } | null {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") return { suffix: Number(m[2]) };
  return { start: Number(m[1]), end: m[2] === "" ? undefined : Number(m[2]) };
}

async function video(bucket: R2Bucket, key: string, rangeHeader: string | null): Promise<Response> {
  const range = parseRange(rangeHeader);
  const headers = (o: R2Object) => ({
    "Content-Type": o.httpMetadata?.contentType ?? "video/mp4",
    "Cache-Control": CACHE,
    "Accept-Ranges": "bytes",
    ETag: o.httpEtag,
  });

  if (!range) {
    const object = await bucket.get(key);
    if (!object) return new Response("Not found", { status: 404 });
    return new Response(object.body, { headers: { ...headers(object), "Content-Length": String(object.size) } });
  }

  const head = await bucket.head(key);
  if (!head) return new Response("Not found", { status: 404 });
  const size = head.size;
  let start: number;
  let end: number;
  if (range.suffix !== undefined) {
    start = Math.max(0, size - range.suffix);
    end = size - 1;
  } else {
    start = range.start ?? 0;
    end = Math.min(range.end ?? size - 1, size - 1);
  }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  const object = await bucket.get(key, { range: { offset: start, length: end - start + 1 } });
  if (!object || !("body" in object)) return new Response("Not found", { status: 404 });
  return new Response(object.body, {
    status: 206,
    headers: {
      ...headers(object),
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
    },
  });
}
