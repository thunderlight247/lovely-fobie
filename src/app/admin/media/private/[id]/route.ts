import { getCloudflareContext } from "@opennextjs/cloudflare";
import { currentStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { servePrivateVideo } from "@/lib/server/r2-video";

/** GET /admin/media/private/<id>[?poster=1]: Studio Desk preview of a private consultation video. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const staff = await currentStaff();
  if (!staff) return new Response("Not found", { status: 404 });
  const id = Number((await params).id);
  const db = getDb();
  let bucket: R2Bucket | undefined;
  try {
    bucket = getCloudflareContext().env.MEDIA;
  } catch {
    bucket = undefined;
  }
  if (!Number.isInteger(id) || id < 1 || !db || !bucket) return new Response("Not found", { status: 404 });
  return servePrivateVideo(db, bucket, id, request);
}
