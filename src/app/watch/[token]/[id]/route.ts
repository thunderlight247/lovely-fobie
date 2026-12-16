import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/lib/server/db";
import { servePrivateVideo } from "@/lib/server/r2-video";
import { findVideoShare } from "@/lib/server/video-shares";

/**
 * GET /watch/<token>/<id>[?poster=1]
 * One of the consultation videos the studio sent to this client, while the link works.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id: rawId } = await params;
  const id = Number(rawId);
  const db = getDb();
  if (!db || !Number.isInteger(id) || id < 1) return new Response("Not found", { status: 404 });
  const share = await findVideoShare(db, token);
  if (!share) return new Response("This link is no longer active. Please contact Lovely Fobie for a new one.", { status: 403 });
  if (!share.videoIds.includes(id)) return new Response("Not found", { status: 404 });

  let bucket: R2Bucket | undefined;
  try {
    bucket = getCloudflareContext().env.MEDIA;
  } catch {
    bucket = undefined;
  }
  if (!bucket) return new Response("Not found", { status: 404 });
  return servePrivateVideo(db, bucket, id, request);
}
