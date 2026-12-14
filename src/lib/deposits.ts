/**
 * Booking payments. Every website booking is secured with at least 50% of
 * the service price (plus any styling added); the online consultation is paid in full (payment unlocks
 * the consultation form and the hair care guides).
 *
 * The price comes from the owner's number in the Studio Desk when set, else
 * from the first "GHS …" amount in the price text (the starting price), so
 * editing the price text keeps deposits right. Used by the booking steps (to
 * show the amount) and by the checkout API (to charge it). Client-safe.
 */

export const DEPOSIT_SHARE = 0.5;

/** Shown on every studio booking: the final price depends on the client's hair. */
export const HAIR_CHARGE_NOTE =
  "Extra charges may apply depending on the length and thickness of your hair. We will tell you the final price before we start.";

/** The service that IS styling: the chosen style's price replaces the service price. */
export const STYLING_SERVICE = "protective-styling";

/** Services paid in full when booking. */
export const PAY_IN_FULL = new Set(["online-hair-consultation"]);

export interface DepositInput {
  slug: string;
  priceGuide: string;
  /** Price set in the Studio Desk (GHS), overrides the price text */
  basePrice?: number;
  /** Fallback when no price can be found */
  depositAmount: number;
}

export interface DepositOptions {
  /** Bridal product tier answer, e.g. "High End Products" */
  tier?: string;
  /** Number of people (bridal party) */
  people?: number;
  /** Starting price (GHS) of the style added to the booking */
  stylePrice?: number;
  /** Promotion: % off the service price (see promo.ts) */
  discountPercent?: number;
}

function amount(text: string): number | null {
  const m = text.replace(/,/g, "").match(/GHS\s*(\d+(?:\.\d+)?)/i);
  return m ? Number(m[1]) : null;
}

/** The starting price in a price text: "From GHS 60" → 60, "Regular GHS 650 · …" → 650. */
export function startingPrice(priceGuide: string): number | null {
  return amount(priceGuide);
}

/** "Regular GHS 650 · High End GHS 2,300" → 2300. */
export function highEndPrice(priceGuide: string): number | null {
  const i = priceGuide.search(/high\s*end/i);
  return i >= 0 ? amount(priceGuide.slice(i)) : null;
}

/** "2–3" → 2, "7 or more" → 7, "Just me" → 1. */
export function peopleFromAnswer(answer: string | undefined): number {
  const n = answer?.match(/\d+/);
  return n ? Math.max(1, Math.min(30, Number(n[0]))) : 1;
}

export function isPayInFull(slug: string): boolean {
  return PAY_IN_FULL.has(slug);
}

/** The full price the payment is based on, or null if unknown. */
export function servicePrice(s: DepositInput, opts: DepositOptions = {}): number | null {
  const highEnd = /high\s*end/i.test(opts.tier ?? "") ? highEndPrice(s.priceGuide) : null;
  const unit = highEnd ?? s.basePrice ?? startingPrice(s.priceGuide);
  if (unit === null || !Number.isFinite(unit) || unit <= 0) return null;
  return unit * (opts.people ?? 1);
}

/** Whole cedis to pay online when booking (after any promotion discount). */
export function depositFor(s: DepositInput, opts: DepositOptions = {}): number {
  const keep = (100 - (opts.discountPercent ?? 0)) / 100;
  // Rounded to the pesewa first, so 19.000000002 does not become 20.
  const cedis = (ghs: number) => Math.ceil(Math.round(ghs * keep * 100) / 100);
  if (isPayInFull(s.slug)) return cedis(servicePrice(s, opts) ?? s.depositAmount);
  const style = opts.stylePrice ?? 0;
  if (s.slug === STYLING_SERVICE && style > 0) return cedis(style * DEPOSIT_SHARE);
  const price = servicePrice(s, opts);
  if (price === null) return cedis(s.depositAmount + Math.ceil(style * DEPOSIT_SHARE));
  return cedis((price + style) * DEPOSIT_SHARE);
}
