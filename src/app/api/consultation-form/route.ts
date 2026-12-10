import { NextResponse } from "next/server";
import { cleanConsultationAnswers } from "@/lib/consultation-form";
import { getDb, nowIso } from "@/lib/server/db";
import { findGuideGrant } from "@/lib/server/guides";
import { overLimit } from "@/lib/server/rate-limit";

/**
 * Saves the client consultation form. Only holders of a valid private link
 * (given after paying for the online consultation) can submit; resubmitting
 * updates the answers.
 */
export async function POST(request: Request) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Please try again shortly." }, { status: 503 });
  let body: { token?: unknown; answers?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const grant = typeof body.token === "string" ? await findGuideGrant(db, body.token) : null;
  if (!grant) return NextResponse.json({ error: "This link is no longer active." }, { status: 403 });
  if (await overLimit(db, `consult-form:${grant.id}`, 30, 3_600_000)) {
    return NextResponse.json({ error: "Too many saves. Please wait a little and try again." }, { status: 429 });
  }

  const { answers, error } = cleanConsultationAnswers(body.answers);
  if (error) return NextResponse.json({ error }, { status: 400 });

  await db
    .prepare(
      `INSERT INTO consultation_forms (grant_id, booking_id, answers, submitted_at, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(grant_id) DO UPDATE SET answers = excluded.answers, updated_at = excluded.updated_at`,
    )
    .bind(grant.id, grant.booking_id, JSON.stringify(answers), nowIso(), nowIso())
    .run();
  return NextResponse.json({ ok: true });
}
