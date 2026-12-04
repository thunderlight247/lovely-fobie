import { NextResponse } from "next/server";
import { TREATMENTS } from "@/lib/site";
import { PaystackConfigError, REFERENCE_PATTERN, verifyTransaction } from "@/lib/paystack";

/**
 * Confirms a payment with Paystack after the customer is redirected back.
 * The return URL alone proves nothing (anyone can type it), so the booking
 * page only shows "deposit paid" when this route says the charge succeeded
 * for the right amount.
 *
 * GET /api/verify-transaction?reference=LFG-DEP-…
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference") ?? "";
  if (!REFERENCE_PATTERN.test(reference)) {
    return NextResponse.json({ verified: false, error: "Invalid payment reference." }, { status: 400 });
  }

  try {
    const { ok, body } = await verifyTransaction(reference);
    const tx = body.data;

    if (!ok || !tx) {
      return NextResponse.json({ verified: false, error: "We could not find that payment." }, { status: 404 });
    }

    const meta = isRecord(tx.metadata) ? tx.metadata : {};
    const treatment = TREATMENTS.find((t) => t.slug === meta.service_slug);
    const amountMatches = !!treatment && tx.currency === "GHS" && tx.amount === treatment.depositAmount * 100;
    const verified = tx.status === "success" && amountMatches;

    return NextResponse.json(
      {
        verified,
        status: tx.status,
        reference: tx.reference,
        amount: tx.amount / 100,
        currency: tx.currency,
        paid_at: tx.paid_at,
        service: treatment?.name ?? null,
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
