import { NextResponse } from "next/server";
import { overLimit } from "@/lib/server/rate-limit";
import { ipHash } from "@/lib/server/records";
import { PaystackConfigError, REFERENCE_PATTERN, verifyTransaction } from "@/lib/paystack";
import { getDb } from "@/lib/server/db";
import { applyTransaction, isVerifiedPayment, resolveExpectation } from "@/lib/server/records";
import { afterBookingPaid } from "@/lib/server/booking-payments";

/**
 * Confirms a payment with Paystack after the customer is redirected back.
 * The return URL alone proves nothing (anyone can type it), so the site only
 * shows "paid" when this route says the charge succeeded for the amount our
 * catalogue expects (deposit or product price × quantity).
 *
 * GET /api/verify-transaction?reference=LFG-DEP-…
 */

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference") ?? "";
  if (!REFERENCE_PATTERN.test(reference)) {
    return NextResponse.json({ verified: false, error: "Invalid payment reference." }, { status: 400 });
  }
  const limitDb = getDb();
  if (limitDb && (await overLimit(limitDb, `verify:${(await ipHash(request)) ?? "unknown"}`, 60, 3_600_000))) {
    return NextResponse.json({ verified: false, error: "Too many checks. Please wait a little." }, { status: 429 });
  }

  try {
    const { ok, body } = await verifyTransaction(reference);
    const tx = body.data;

    if (!ok || !tx) {
      return NextResponse.json({ verified: false, error: "We could not find that payment." }, { status: 404 });
    }

    // Recompute what this payment SHOULD have been from our own catalogue.
    const db = getDb();
    const exp = await resolveExpectation(db, tx);
    const verified = isVerifiedPayment(tx, exp);

    // Keep the dashboard in step (the webhook does the same; both are idempotent),
    // then confirm the booking, send the confirmation, unlock a paid consultation.
    let accessUrl: string | undefined;
    let manageUrl: string | undefined;
    let booking: { service: string; date: string | null; time: string | null; name: string } | null = null;
    if (db) {
      await applyTransaction(db, tx, exp).catch((error) => console.error("Could not record payment.", error));
      if (verified && exp.kind === "deposit") {
        const after = await afterBookingPaid(db, tx.reference).catch(() => ({}) as { accessUrl?: string; manageUrl?: string });
        accessUrl = after.accessUrl;
        manageUrl = after.manageUrl;
        const row = await db
          .prepare("SELECT b.service_name, b.preferred_date, b.preferred_time, b.client_name FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.reference = ?")
          .bind(tx.reference)
          .first<{ service_name: string; preferred_date: string | null; preferred_time: string | null; client_name: string }>();
        if (row) booking = { service: row.service_name, date: row.preferred_date, time: row.preferred_time, name: row.client_name };
      }
    }

    return NextResponse.json(
      {
        verified,
        status: tx.status,
        reference: tx.reference,
        amount: tx.amount / 100,
        base_amount: exp.base === null ? null : exp.base / 100,
        currency: tx.currency,
        paid_at: tx.paid_at,
        kind: exp.kind,
        service: exp.kind === "deposit" ? exp.itemName : null,
        product: exp.kind === "product" ? exp.itemName : null,
        quantity: exp.quantity,
        access_url: accessUrl ?? null,
        manage_url: manageUrl ?? null,
        booking,
        test_mode: tx.domain === "test",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof PaystackConfigError) {
      console.error(`Paystack is not configured: ${error.message}`);
      return NextResponse.json({ verified: false, error: "Payment checks are unavailable right now." }, { status: 503 });
    }
    console.error("Paystack verify request failed.", error);
    return NextResponse.json({ verified: false, error: "Unable to reach Paystack. Please try again." }, { status: 502 });
  }
}
