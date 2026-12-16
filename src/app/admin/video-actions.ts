"use server";

import { revalidatePath } from "next/cache";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { FormState } from "./actions";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { cleanText } from "@/lib/server/records";
import { logActivity } from "@/lib/server/studio-records";
import { checkSpot, freeSpot, keyUnused } from "@/lib/server/video-admin";

/** Studio Desk videos (migration 0013), owner only. */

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
  const row = id ? await db.prepare("SELECT id FROM site_videos WHERE id = ?").bind(id).first() : null;
  if (!row) return { error: "That video no longer exists. Please refresh the page." };
  const choice = await checkSpot(db, cleanText(form.get("spot"), 120), cleanText(form.get("category"), 12));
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
