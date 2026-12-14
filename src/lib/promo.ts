/**
 * Time-limited promotions. Client-safe: the booking steps and the shop use it
 * to show the discount, and the checkout API uses it to charge the discounted
 * amount (the server's clock decides, never the browser's).
 *
 * Dates are Ghana dates (Africa/Accra is UTC+0 all year, so the UTC date is
 * the studio's date). A promo switches on and off by itself: edit the dates
 * here to run it again another year.
 */

export interface Promo {
  id: string;
  /** Short name shown to clients and staff */
  name: string;
  /** The day it runs (YYYY-MM-DD, Ghana) */
  day: string;
  /** First day the site announces it ahead (YYYY-MM-DD) */
  teaserFrom: string;
  /** % off every service booked on the day, whatever the appointment date */
  servicePercent: number;
  /** % off every product bought on the day */
  productPercent: number;
  /** Products bought on the day are delivered from this date (YYYY-MM-DD) */
  productDeliveryFrom?: string;
}

export const PROMOS: readonly Promo[] = [
  {
    id: "birthday-2026",
    name: "Birthday Promo",
    day: "2026-12-18",
    teaserFrom: "2026-12-14",
    servicePercent: 5,
    productPercent: 15,
    productDeliveryFrom: "2027-01-10",
  },
];

/** Today's date in Ghana (YYYY-MM-DD). */
export function ghanaDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** The promo running today, if any. */
export function activePromo(now: Date = new Date()): Promo | null {
  const today = ghanaDate(now);
  return PROMOS.find((p) => p.day === today) ?? null;
}

/** A promo announced ahead of its day (from teaserFrom up to the day before). */
export function upcomingPromo(now: Date = new Date()): Promo | null {
  const today = ghanaDate(now);
  return PROMOS.find((p) => p.teaserFrom <= today && today < p.day) ?? null;
}

export function findPromo(id: string | null | undefined): Promo | null {
  return PROMOS.find((p) => p.id === id) ?? null;
}

/** Whole pesewas after taking `percent` off (rounded to the nearest pesewa). */
export function discountPesewas(pesewas: number, percent: number): number {
  if (!percent) return pesewas;
  return Math.round((pesewas * (100 - percent)) / 100);
}

/** "18 December" / "10 January 2027". */
export function promoDate(iso: string, withYear = false): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" });
}
