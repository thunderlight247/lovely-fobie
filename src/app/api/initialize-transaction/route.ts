import { NextResponse } from "next/server";
import { TREATMENTS } from "@/lib/site";
import { PaystackConfigError, initializeTransaction, isTestKey, getSecretKey, newReference } from "@/lib/paystack";

/**
 * Starts a Paystack checkout for a booking deposit.
 *
 * The browser only says WHICH treatment is being booked; the amount always
 * comes from the treatment catalogue here, so it cannot be changed client-side.
 *
 * Body: { email, service: <treatment slug>, details?: { fullName, phone, … } }
 */

const DETAIL_FIELDS = [
  ["fullName", "Client name"],
  ["phone", "Phone"],
  ["preferredDate", "Preferred date"],
  ["preferredTime", "Preferred time"],
  ["hairType", "Hair type"],
  ["hairLength", "Hair length"],
  ["preferredStyle", "Style notes"],
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOST_PATTERN = /^[A-Za-z0-9.-]+(:\d{1,5})?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clean(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function siteOrigin(request: Request): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  if (HOST_PATTERN.test(host)) {
    const forwarded = request.headers.get("x-forwarded-proto");
    const proto = forwarded === "http" || forwarded === "https" ? forwarded : host.startsWith("localhost") ? "http" : "https";
    return `${proto}://${host}`;
  }
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }

  const email = clean(body.email, 254).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: "A valid email address is required for your receipt." }, { status: 400 });
  }

  const treatment = TREATMENTS.find((t) => t.slug === body.service);
  if (!treatment) {
    return NextResponse.json({ error: "Please choose a service to book." }, { status: 400 });
  }

  const details = isRecord(body.details) ? body.details : {};
  const customFields = [
    { display_name: "Service", variable_name: "service", value: treatment.name },
    ...DETAIL_FIELDS.map(([key, label]) => ({ display_name: label, variable_name: key, value: clean(details[key]) })).filter(
      (f) => f.value,
    ),
  ];

  let testMode: boolean;
  try {
    testMode = isTestKey(getSecretKey());
  } catch (error) {
    if (error instanceof PaystackConfigError) {
      console.error(`Paystack is not configured: ${error.message}`);
      return NextResponse.json({ error: "Online deposits are not available right now. Please book on WhatsApp." }, { status: 503 });
    }
    throw error;
  }

  try {
    const { ok, body: result } = await initializeTransaction({
      email,
      amount: treatment.depositAmount * 100,
      reference: newReference("DEP"),
      callbackUrl: `${siteOrigin(request)}/contact?status=deposit_return`,
      metadata: {
        kind: "deposit",
        service_slug: treatment.slug,
        custom_fields: customFields,
      },
    });

    if (ok && result.data?.authorization_url) {
      return NextResponse.json({
        authorization_url: result.data.authorization_url,
        reference: result.data.reference,
        amount: treatment.depositAmount,
        test_mode: testMode,
      });
    }
    console.error("Paystack initialize failed:", result.message);
    return NextResponse.json({ error: "Paystack could not start the checkout. Please try again." }, { status: 502 });
  } catch (error) {
    console.error("Paystack initialize request failed.", error);
    return NextResponse.json({ error: "Unable to reach Paystack. Please try again." }, { status: 502 });
  }
}
