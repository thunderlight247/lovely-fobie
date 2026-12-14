import { NextResponse } from "next/server";
import { checkSelection } from "@/lib/booking-selection";
import { styleOptions } from "@/lib/styling";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";
import { overLimit } from "@/lib/server/rate-limit";
import { cleanText, ipHash } from "@/lib/server/records";
import { FORBIDDEN_ORIGIN, sameOrigin } from "@/lib/server/request-guard";
import { changeServices, editState, findBookingByToken, saveClientReview } from "@/lib/server/booking-manage";

/**
 * The client's private booking page talks to this route.
 *   { token, action: "services", selection: { services: [slugs], style? } }
 *   { token, action: "review", rating: 1-5, body, author }
 * The token in the link is the only key; every rule is checked here again.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json(FORBIDDEN_ORIGIN, { status: 403 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Please try again shortly." }, { status: 503 });
  if (await overLimit(db, `my-booking:${(await ipHash(request)) ?? "unknown"}`, 30, 3_600_000)) {
    return NextResponse.json({ error: "Too many changes. Please wait a little, or message us on WhatsApp." }, { status: 429 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const booking = await findBookingByToken(db, typeof body.token === "string" ? body.token : "");
  if (!booking) return NextResponse.json({ error: "This booking link is not active. Message us on WhatsApp for a new one." }, { status: 404 });

  if (body.action === "services") {
    const state = editState(booking);
    if (!state.open) return NextResponse.json({ error: state.reason ?? "This booking is closed for changes." }, { status: 409 });
    const { treatments, priceGroups } = await getCatalog();
    const check = checkSelection(body.selection, treatments, styleOptions(priceGroups));
    if (!check.ok || !check.selection) return NextResponse.json({ error: check.error }, { status: 400 });
    const result = await changeServices(db, booking, check.selection);
    return NextResponse.json({ ok: true, changed: result.changed, name: result.name });
  }

  if (body.action === "review") {
    if (booking.status !== "completed") {
      return NextResponse.json({ error: "You can review your visit once the studio marks it complete." }, { status: 409 });
    }
    const rating = Number(body.rating);
    const text = cleanText(body.body, 1200);
    const author = cleanText(body.author, 60);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: "Please choose 1 to 5 stars." }, { status: 400 });
    if (text.length < 5) return NextResponse.json({ error: "Please write a few words about your visit." }, { status: 400 });
    if (author.length < 2) return NextResponse.json({ error: "Please enter the name to show with your review." }, { status: 400 });
    try {
      const saved = await saveClientReview(db, booking, { rating, body: text, author });
      return NextResponse.json({ ok: true, created: saved.created });
    } catch (error) {
      console.error("Client review not saved.", error);
      return NextResponse.json({ error: "We could not save your review just now. Please try again later." }, { status: 503 });
    }
  }

  return NextResponse.json({ error: "Unknown request." }, { status: 400 });
}
