/** Reads "bytes=start-end", "bytes=start-" or "bytes=-suffix" (one range only). */
function parseRange(header: string | null): { start?: number; end?: number; suffix?: number } | null {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") return { suffix: Number(m[2]) };
  return { start: Number(m[1]), end: m[2] === "" ? undefined : Number(m[2]) };
}

/** Streams a video from R2, answering byte-range requests (Safari and iPhones need them). */
export async function serveVideo(
  bucket: R2Bucket,
  key: string,
  rangeHeader: string | null,
  cacheControl: string,
  extra: Record<string, string> = {},
): Promise<Response> {
  const range = parseRange(rangeHeader);
  const headers = (o: R2Object) => ({
    "Content-Type": o.httpMetadata?.contentType ?? "video/mp4",
    "Cache-Control": cacheControl,
    ...extra,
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

const PRIVATE_HEADERS = { "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

/**
 * Serves a private consultation video (or its poster with ?poster=1) by row
 * id. The caller has already checked who is asking.
 */
export async function servePrivateVideo(
  db: D1Database,
  bucket: R2Bucket,
  id: number,
  request: Request,
): Promise<Response> {
  const row = await db
    .prepare("SELECT r2_key, poster_key FROM site_videos WHERE id = ? AND r2_key LIKE 'pvid/%'")
    .bind(id)
    .first<{ r2_key: string; poster_key: string | null }>();
  if (!row) return new Response("Not found", { status: 404 });

  if (new URL(request.url).searchParams.get("poster") === "1") {
    if (!row.poster_key) return new Response("Not found", { status: 404 });
    const poster = await bucket.get(row.poster_key);
    if (!poster) return new Response("Not found", { status: 404 });
    return new Response(poster.body, {
      headers: { "Content-Type": poster.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "private, max-age=3600", ...PRIVATE_HEADERS },
    });
  }
  return serveVideo(bucket, row.r2_key, request.headers.get("range"), "private, max-age=3600", PRIVATE_HEADERS);
}
