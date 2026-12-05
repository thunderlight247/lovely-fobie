import { NextResponse } from "next/server";
import { TREATMENTS } from "@/lib/site";
import { findProduct, productTotalPesewas } from "@/lib/products";
import { PaystackConfigError, REFERENCE_PATTERN, verifyTransaction } from "@/lib/paystack";

/**
 * Confirms a payment with Paystack after the customer is redirected back.
 * The return URL alone proves nothing (anyone can type it), so the site only
 * shows "paid" when this route says the charge succeeded for the amount our
 * catalogue expects (deposit or product price × quantity).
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

    // Recompute what this payment SHOULD have been from our own catalogue.
    const meta = isRecord(tx.metadata) ? tx.metadata : {};
    let expected: number | null = null;
    let item: string | null = null;
    let quantity: number | null = null;
    if (meta.kind === "product") {
      const product = findProduct(meta.product_slug);
      // Paystack may hand metadata numbers back as strings ("3").
      const q = Number(meta.quantity);
      quantity = Number.isInteger(q) ? q : null;
      expected = product && quantity !== null ? productTotalPesewas(product, quantity) : null;
      item = product?.name ?? null;
    } else {
      const treatment = TREATMENTS.find((t) => t.slug === meta.service_slug);
      expected = treatment ? treatment.depositAmount * 100 : null;
      item = treatment?.name ?? null;
    }
    const verified = tx.status === "success" && tx.currency === "GHS" && expected !== null && tx.amount === expected;

    return NextResponse.json(
      {
        verified,
        status: tx.status,
        reference: tx.reference,
        amount: tx.amount / 100,
        currency: tx.currency,
        paid_at: tx.paid_at,
        kind: meta.kind === "product" ? "product" : "deposit",
        service: meta.kind === "product" ? null : item,
        product: meta.kind === "product" ? item : null,
        quantity,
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
