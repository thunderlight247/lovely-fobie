import { NextResponse } from "next/server";
import { PaystackConfigError, getSecretKey, type VerifiedTransaction } from "@/lib/paystack";
import { hexEqual, hmacSha512Hex } from "@/lib/server/crypto";
import { getDb } from "@/lib/server/db";
import { applyTransaction } from "@/lib/server/records";
import { afterBookingPaid } from "@/lib/server/booking-payments";

/**
 * Paystack webhook (set in Paystack → Settings → API Keys & Webhooks):
 *   https://<your-domain>/api/paystack/webhook
 *
 * Records payments even when the customer closes the tab before returning to
 * the site. Only requests signed with our secret key are accepted.
 */
export async function POST(request: Request) {
  let secret: string;
  try {
    secret = getSecretKey();
  } catch (error) {
    if (error instanceof PaystackConfigError) return NextResponse.json({ error: "Not configured." }, { status: 503 });
    throw error;
  }

  const raw = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  if (!signature || !hexEqual(await hmacSha512Hex(secret, raw), signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: { event?: string; data?: VerifiedTransaction };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const db = getDb();
  if (db && event.event === "charge.success" && event.data?.reference) {
    // Paystack retries until it gets a 200, so a failed write returns 500.
    try {
      await applyTransaction(db, event.data);
      await afterBookingPaid(db, event.data.reference).catch((error) => console.error("Post-payment steps failed.", error));
    } catch (error) {
      console.error("Webhook could not record payment.", error);
      return NextResponse.json({ error: "Could not record." }, { status: 500 });
    }
  }
  return NextResponse.json({ received: true });
}
