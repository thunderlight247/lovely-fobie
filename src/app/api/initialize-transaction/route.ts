import { NextResponse } from "next/server";
import { findProduct, productTotalPesewas } from "@/lib/products";
import { getCatalog } from "@/lib/server/catalog";
import { overLimit } from "@/lib/server/rate-limit";
import { FORBIDDEN_ORIGIN, sameOrigin } from "@/lib/server/request-guard";
import { depositFor, peopleFromAnswer } from "@/lib/deposits";
import { chargeFor } from "@/lib/fees";
import { dayOffMessage } from "@/lib/days-off";
import { activePromo, discountPesewas, promoDate } from "@/lib/promo";
import { newManageToken, saveBookingExtras } from "@/lib/server/booking-manage";
import { NO_STYLE, OTHER_STYLE, bookingName, canAddStyling, styleOptions, stylePrice } from "@/lib/styling";
import { FIRST_TIME_CLIENT, addOnsDeposit, isAddOn, isFirstVisitFree, takesAddOns } from "@/lib/add-ons";
import { selectionName } from "@/lib/booking-selection";
import { earlierVisits } from "@/lib/server/studio-records";

/** Domain for placeholder emails when a client books with phone only. */
const PLACEHOLDER_EMAIL_DOMAIN = "clients.lovelyfobieghc.com";
import { PaystackConfigError, initializeTransaction, isTestKey, getSecretKey, newReference } from "@/lib/paystack";
import { getDb } from "@/lib/server/db";
import { cleanDate, cleanText, createBooking, ipHash, recordPendingPayment } from "@/lib/server/records";

/**
 * Starts a Paystack checkout.
 *
 * The browser only says WHAT is being paid for; the amount always comes from
 * the server-side catalogue (code defaults plus Studio Desk settings), so it
 * cannot be changed client-side.
 *
 * Deposit: { kind?: "deposit", email, service: <treatment slug>, addOns?: <add-on slugs>, details?: {style?: <price list style name>, …} }
 * Product: { kind: "product", email, product: <product slug>, quantity, details?: {…} }
 */

const DETAIL_FIELDS = [
  ["fullName", "Client name"],
  ["phone", "Phone"],
  ["preferredDate", "Preferred date"],
  ["preferredTime", "Preferred time"],
  ["hairType", "Hair type"],
  ["hairLength", "Hair length"],
  ["preferredStyle", "Style notes"],
  ["clientStatus", "Visit type"],
  ["referralSource", "Heard about us"],
  ["referredBy", "Referred by"],
  ["referrerName", "Referred by (name)"],
  ["referrerPhone", "Referred by (phone)"],
  ["tier", "Products"],
  ["party", "People"],
  ["orderNotes", "Order notes"],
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
  // The configured address wins: request headers can be forged.
  const configured = (process.env.SITE_URL ?? "").trim().replace(/\/$/, "");
  if (configured) return configured;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  if (HOST_PATTERN.test(host)) {
    const forwarded = request.headers.get("x-forwarded-proto");
    const proto = forwarded === "http" || forwarded === "https" ? forwarded : host.startsWith("localhost") ? "http" : "https";
    return `${proto}://${host}`;
  }
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json(FORBIDDEN_ORIGIN, { status: 403 });
  // Limit checkouts per visitor network so the calendar cannot be flooded.
  const limitDb = getDb();
  if (limitDb) {
    const visitor = (await ipHash(request)) ?? "unknown";
    if (await overLimit(limitDb, `checkout:${visitor}`, 12, 3_600_000)) {
      return NextResponse.json({ error: "Too many attempts. Please wait a little and try again, or chat with us on WhatsApp." }, { status: 429 });
    }
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }
  if (body.consent !== true) {
    return NextResponse.json({ error: "Please tick the box to agree to the terms and privacy policy." }, { status: 400 });
  }

  // Paystack needs an email. Deposit bookings may leave it out (many clients use
  // phone only): then a placeholder on our own domain is used and no receipt is
  // emailed; the client gets an SMS confirmation instead.
  const typedEmail = clean(body.email, 254).toLowerCase();
  const detailsIn = isRecord(body.details) ? body.details : {};
  let email = typedEmail;
  if (!EMAIL_PATTERN.test(email)) {
    const digits = clean(detailsIn.phone, 40).replace(/\D/g, "");
    if (body.kind === "product" || digits.length < 9) {
      return NextResponse.json({ error: "A valid email address is required for your receipt." }, { status: 400 });
    }
    email = `client-${digits}@${PLACEHOLDER_EMAIL_DOMAIN}`;
  }

  /** Our price in pesewas; Paystack's fee is added below. */
  let amount: number;
  let label: { display_name: string; variable_name: string; value: string }[];
  let kindMeta: Record<string, unknown>;
  let returnPath: string;
  let prefix: string;
  let record: { kind: "deposit" | "product"; slug: string; name: string; quantity: number };
  /** Booking extras kept with the booking (deposits only) */
  let bookingExtras: { style: string; addOns: string[]; discountPercent: number; promoId: string | null; promoNote: string } = {
    style: "",
    addOns: [],
    discountPercent: 0,
    promoId: null,
    promoNote: "",
  };

  const { products, treatments, priceGroups, settings } = await getCatalog();
  // A promotion counts when the checkout starts on its day (server clock, Ghana date).
  const promo = activePromo();

  if (body.kind === "product") {
    const product = findProduct(body.product, products);
    if (!product) {
      return NextResponse.json({ error: "That product could not be found." }, { status: 400 });
    }
    const quantity = typeof body.quantity === "number" ? body.quantity : 1;
    const total = productTotalPesewas(product, quantity);
    if (total === null) {
      return NextResponse.json(
        {
          error:
            product.price === undefined
              ? "This product is not available for online payment. Please order on WhatsApp."
              : product.inStock === false
              ? "This product is out of stock right now. Please ask on WhatsApp."
              : "Please choose a quantity between 1 and 10.",
        },
        { status: 400 },
      );
    }
    const off = promo?.productPercent ?? 0;
    amount = discountPesewas(total, off);
    const promoText =
      promo && off
        ? `${promo.name}: ${off}% off${promo.productDeliveryFrom ? `, delivery from ${promoDate(promo.productDeliveryFrom, true)}` : ""}`
        : "";
    label = [
      { display_name: "Product", variable_name: "product", value: product.name },
      { display_name: "Quantity", variable_name: "quantity", value: String(quantity) },
      ...(promoText ? [{ display_name: "Promo", variable_name: "promo", value: promoText }] : []),
    ];
    kindMeta = { kind: "product", product_slug: product.slug, quantity, discount_percent: off, promo: promo && off ? promo.id : null };
    returnPath = "/products?status=order_return";
    prefix = "ORD";
    // The promo travels in the item name, so staff see it on every payment screen.
    record = { kind: "product", slug: product.slug, name: promoText ? `${product.name} (${promoText})` : product.name, quantity };
  } else {
    const treatment = treatments.find((t) => t.slug === body.service);
    if (!treatment) {
      return NextResponse.json({ error: "Please choose a service to book." }, { status: 400 });
    }
    // Add-ons (src/lib/add-ons.ts) are only booked together with a main service.
    if (isAddOn(treatment.slug)) {
      return NextResponse.json(
        { error: `${treatment.name} is an add-on, so it can't be booked on its own. Please choose a main service and add it there.` },
        { status: 400 },
      );
    }
    const askedAddOns = Array.isArray(body.addOns) ? [...new Set(body.addOns.filter((s): s is string => typeof s === "string"))] : [];
    const addOns = askedAddOns.map((slug) => treatments.find((t) => t.slug === slug && isAddOn(t.slug) && t.category === treatment.category));
    if (askedAddOns.length > 0 && (!takesAddOns(treatment) || askedAddOns.length > 3 || addOns.some((a) => !a))) {
      return NextResponse.json({ error: "Those add-ons can't be added to this service. Please go back and choose them again." }, { status: 400 });
    }
    const chosenAddOns = addOns.filter((a): a is NonNullable<typeof a> => !!a);
    // Holiday breaks (src/lib/days-off.ts): no bookings, with the nearest open days.
    const today = new Date().toISOString().slice(0, 10);
    const holiday = dayOffMessage(cleanDate(detailsIn.preferredDate), settings.hours.filter((h) => h.closed).map((h) => h.day), today);
    if (holiday) return NextResponse.json({ error: holiday }, { status: 400 });
    // The browser names a style; its price comes from our price list.
    const styles = styleOptions(priceGroups);
    const asked = canAddStyling(treatment) ? clean(detailsIn.style, 80) : "";
    const style = asked === NO_STYLE ? "" : asked;
    if (style && style !== OTHER_STYLE && !styles.some((s) => s.name === style)) {
      return NextResponse.json({ error: "That style is no longer on our list. Please go back and choose your styling again." }, { status: 400 });
    }
    const name = chosenAddOns.length
      ? selectionName({ services: [treatment.slug, ...chosenAddOns.map((a) => a.slug)], style }, treatments)
      : bookingName(treatment, style);
    const off = promo?.servicePercent ?? 0;
    amount =
      (depositFor(treatment, {
        stylePrice: stylePrice(style, styles),
        tier: clean(detailsIn.tier, 40),
        people: treatment.slug === "bridal-party" ? peopleFromAnswer(clean(detailsIn.party, 20)) : 1,
        discountPercent: off,
      }) +
        addOnsDeposit(chosenAddOns, off)) *
      100;
    const promoNote = promo && off ? `${promo.name}: ${off}% off services` : "";
    label = [
      { display_name: "Service", variable_name: "service", value: name },
      ...(promoNote ? [{ display_name: "Promo", variable_name: "promo", value: promoNote }] : []),
    ];
    // Style and discount travel too, so the payment check can redo this sum (see resolveExpectation).
    kindMeta = {
      kind: "deposit",
      service_slug: treatment.slug,
      style,
      add_ons: chosenAddOns.map((a) => a.slug),
      discount_percent: off,
      promo: promo && off ? promo.id : null,
    };
    bookingExtras = { style, addOns: chosenAddOns.map((a) => a.slug), discountPercent: off, promoId: promo && off ? promo.id : null, promoNote };
    returnPath = "/book?status=deposit_return";
    prefix = "DEP";
    record = { kind: "deposit", slug: treatment.slug, name, quantity: 1 };
  }

  const details = isRecord(body.details) ? body.details : {};
  // The customer pays Paystack's fee, so we receive exactly our price.
  const charge = chargeFor(amount / 100);
  const customFields = [
    ...label,
    { display_name: "Price (GHS)", variable_name: "base_amount", value: (charge.basePesewas / 100).toFixed(2) },
    { display_name: "Processing fee (GHS)", variable_name: "processing_fee", value: (charge.feePesewas / 100).toFixed(2) },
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
      return NextResponse.json({ error: "Online payments are not available right now. Please try again shortly, or chat with us on WhatsApp." }, { status: 503 });
    }
    throw error;
  }

  try {
    const { ok, body: result } = await initializeTransaction({
      email,
      amount: charge.totalPesewas,
      reference: newReference(prefix),
      callbackUrl: `${siteOrigin(request)}${returnPath}`,
      metadata: { ...kindMeta, custom_fields: customFields },
    });

    if (ok && result.data?.authorization_url) {
      await saveForDashboard(request, {
        reference: result.data.reference,
        email: EMAIL_PATTERN.test(typedEmail) ? typedEmail : "",
        amount: charge.basePesewas,
        charge: charge.totalPesewas,
        testMode,
        details,
        extras: bookingExtras,
        ...record,
      });
      return NextResponse.json({
        authorization_url: result.data.authorization_url,
        reference: result.data.reference,
        amount: charge.totalPesewas / 100,
        base_amount: charge.basePesewas / 100,
        fee: charge.feePesewas / 100,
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

/**
 * Puts the attempt in the dashboard (Cloudflare only): a booking request for
 * deposits, plus a pending payment the webhook/verify call later completes.
 * Never blocks the checkout: failures are only logged.
 */
async function saveForDashboard(
  request: Request,
  p: {
    reference: string;
    email: string;
    amount: number;
    charge: number;
    testMode: boolean;
    details: Record<string, unknown>;
    extras: { style: string; addOns: string[]; discountPercent: number; promoId: string | null; promoNote: string };
    kind: "deposit" | "product";
    slug: string;
    name: string;
    quantity: number;
  },
) {
  const db = getDb();
  if (!db) return;
  try {
    const customerName = cleanText(p.details.fullName, 120);
    const phone = cleanText(p.details.phone, 40);
    let bookingId: number | null = null;
    if (p.kind === "deposit") {
      // First-visit bonus (free trimming): the client's answer, checked against earlier visits on this number.
      let bonusNote = "";
      if (p.extras.addOns.some(isFirstVisitFree)) {
        const saysFirst = cleanText(p.details.clientStatus, 60) === FIRST_TIME_CLIENT;
        const before = saysFirst ? await earlierVisits(db, phone) : null;
        bonusNote = !saysFirst
          ? "Trimming: returning client, GHS 15 at the studio"
          : before
            ? `Trimming: says first visit, but this number has ${before} earlier booking${before === 1 ? "" : "s"}. Check before giving it free`
            : "Trimming: FREE first-visit bonus";
      }
      const noteParts = [
        p.extras.promoNote,
        bonusNote,
        cleanText(p.details.preferredStyle, 600),
        cleanText(p.details.clientStatus, 60) ? `Visit: ${cleanText(p.details.clientStatus, 60)}` : "",
        cleanText(p.details.referralSource, 60) || cleanText(p.details.referredBy, 120)
          ? `Heard via: ${[cleanText(p.details.referralSource, 60), cleanText(p.details.referredBy, 120)].filter(Boolean).join(" — ")}`
          : "",
      ].filter(Boolean);

      bookingId = await createBooking(db, {
        clientName: customerName || p.email || phone,
        phone,
        email: p.email,
        serviceSlug: p.slug,
        serviceName: p.name,
        preferredDate: cleanDate(p.details.preferredDate),
        preferredTime: cleanText(p.details.preferredTime, 20),
        hairType: cleanText(p.details.hairType, 40),
        hairLength: cleanText(p.details.hairLength, 40),
        clientNotes: noteParts.join(" · ").slice(0, 1000),
        source: "deposit",
        ipHash: await ipHash(request),
        referrerPhone: cleanText(p.details.referrerPhone, 40),
        referrerName: cleanText(p.details.referrerName, 120),
      });
      // Private change/review link, services and promo (needs migration 0011; skipped quietly before it).
      await saveBookingExtras(db, bookingId, {
        token: newManageToken(),
        selection: { services: [p.slug, ...p.extras.addOns], style: p.extras.style || undefined },
        discountPercent: p.extras.discountPercent,
        promoId: p.extras.promoId,
      });
    }
    await recordPendingPayment(db, {
      reference: p.reference,
      kind: p.kind,
      bookingId,
      itemSlug: p.slug,
      itemName: p.name,
      quantity: p.quantity,
      amountPesewas: p.amount,
      chargePesewas: p.charge,
      customerName,
      phone,
      email: p.email,
      testMode: p.testMode,
    });
  } catch (error) {
    console.error("Could not save checkout for the dashboard.", error);
  }
}
