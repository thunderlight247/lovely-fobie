import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/catalog";
import { getDb, nowIso } from "@/lib/server/db";
import { cleanText, ipHash } from "@/lib/server/records";
import { FORBIDDEN_ORIGIN, sameOrigin } from "@/lib/server/request-guard";

/** Adds a client to the waiting list (told by SMS when a slot frees up). */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json(FORBIDDEN_ORIGIN, { status: 403 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Please try again shortly." }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (body.consent !== true) return NextResponse.json({ error: "Please tick the box to agree to be contacted." }, { status: 400 });
  const name = cleanText(body.name, 120);
  const phone = cleanText(body.phone, 40);
  if (name.length < 2) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 9) return NextResponse.json({ error: "Please enter a phone number we can text." }, { status: 400 });
  const { treatments } = await getCatalog();
  const service = treatments.find((t) => t.slug === body.service);
  if (!service) return NextResponse.json({ error: "Please choose a service." }, { status: 400 });

  const hash = await ipHash(request);
  if (hash) {
    const since = new Date(Date.now() - 3_600_000).toISOString();
    const n = await db.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE ip_hash = ? AND created_at > ?").bind(hash, since).first<{ n: number }>();
    if ((n?.n ?? 0) >= 5) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }
  const days = Array.isArray(body.days) ? body.days.filter((d): d is string => typeof d === "string").slice(0, 7).join(", ") : "";
  await db
    .prepare(
      `INSERT INTO waitlist (client_name, phone, service_slug, service_name, preferred_days, preferred_time, notes, ip_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(name, phone, service.slug, service.name, days || "Any day", cleanText(body.time, 30) || "Any time", cleanText(body.notes, 400) || null, hash, nowIso())
    .run();
  return NextResponse.json({ ok: true });
}
