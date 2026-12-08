import { getCloudflareContext } from "@opennextjs/cloudflare";
import { EBOOKS } from "@/lib/ebooks";
import { getDb } from "@/lib/server/db";
import { findGuideGrant, guideKey } from "@/lib/server/guides";

/**
 * GET /guides/file/<token>/<slug>[?download=1]
 * Streams a guide PDF to someone holding a valid (unrevoked) guide link.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string; slug: string }> }) {
  const { token, slug } = await params;
  const book = EBOOKS.find((b) => b.slug === slug);
  const db = getDb();
  if (!book || !db) return new Response("Not found", { status: 404 });

  const grant = await findGuideGrant(db, token);
  if (!grant) return new Response("This link is no longer active. Please contact Lovely Fobie for a new one.", { status: 403 });

  let bucket: R2Bucket | undefined;
  try {
    bucket = getCloudflareContext().env.MEDIA;
  } catch {
    bucket = undefined;
  }
  const object = await bucket?.get(guideKey(book.slug));
  if (!object) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.get("download") === "1";
  const filename = `${book.title.replace(/[^A-Za-z0-9 -]/g, "").trim()} - Lovely Fobie.pdf`;
  return new Response(object.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  });
}
