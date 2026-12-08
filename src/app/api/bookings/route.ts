import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";
import { cleanDate, cleanText, createBooking, ipHash, tooManyBookings } from "@/lib/server/records";

/**
 * Saves a booking request sent from the website's WhatsApp form so it shows in
 * the dashboard. The WhatsApp message is still the main channel: this never
 * blocks it, and returns { saved: false } when the database is not connected.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const db = getDb();
  if (!db) return NextResponse.json({ saved: false });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ saved: false, error: "Invalid request." }, { status: 400 });
  }
  if (!isRecord(body)) return NextResponse.json({ saved: false, error: "Invalid request." }, { status: 400 });

  const clientName = cleanText(body.fullName, 120);
  const phone = cleanText(body.phone, 40);
  const serviceName = cleanText(body.serviceNeeded, 120);
  if (clientName.length < 2 || !/\d{6,}/.test(phone.replace(/\D/g, "")) || !serviceName) {
    return NextResponse.json({ saved: false, error: "Name, phone and service are required." }, { status: 400 });
  }

  const hash = await ipHash(request);
  if (await tooManyBookings(db, hash)) {
    return NextResponse.json({ saved: false, error: "Too many requests. Please message us on WhatsApp." }, { status: 429 });
  }

  const treatment = (await getCatalog()).allTreatments.find((t) => t.name === serviceName || t.slug === serviceName);
  const noteParts = [
    cleanText(body.preferredStyle, 600),
    cleanText(body.clientStatus, 60) ? `Visit: ${cleanText(body.clientStatus, 60)}` : "",
    cleanText(body.referralSource, 60) || cleanText(body.referredBy, 120)
      ? `Heard via: ${[cleanText(body.referralSource, 60), cleanText(body.referredBy, 120)].filter(Boolean).join(" — ")}`
      : "",
  ].filter(Boolean);

  const id = await createBooking(db, {
    clientName,
    phone,
    email: cleanText(body.email, 254),
    serviceSlug: treatment?.slug ?? null,
    serviceName: treatment?.name ?? serviceName,
    preferredDate: cleanDate(body.preferredDate),
    preferredTime: cleanText(body.preferredTime, 20),
    hairType: treatment?.category === "hair" ? cleanText(body.hairType, 40) : "",
    hairLength: treatment?.category === "hair" ? cleanText(body.hairLength, 40) : "",
    clientNotes: noteParts.join(" · ").slice(0, 1000),
    source: "whatsapp",
    ipHash: hash,
  });
  return NextResponse.json({ saved: true, id });
}
