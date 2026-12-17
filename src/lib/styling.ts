/**
 * Styling clients can add to any studio booking. The styles and prices are the
 * "Styling & Add-ons" lines of the price list, so price edits in the Studio
 * Desk apply to bookings too. Client-safe.
 */
import { STYLING_SERVICE, startingPrice } from "./deposits";
import type { PriceGroup } from "./price-list";

export interface StyleOption {
  name: string;
  /** Price text, e.g. "From GHS 20" */
  price: string;
}

export const NO_STYLE = "No styling";
/** A style that is not on the list: described in the notes, priced at the studio. */
export const OTHER_STYLE = "Other style";

export function styleOptions(groups: readonly PriceGroup[]): StyleOption[] {
  return groups.flatMap((g) => g.items.filter((i) => i.style).map((i) => ({ name: i.name, price: i.price })));
}

/** Styling can be added to anything done in person (not online calls, courses or skincare consultations). */
export function canAddStyling(service: { slug: string; category: string }): boolean {
  return service.slug !== "online-hair-consultation" && service.category !== "training" && service.category !== "skin";
}

/** Starting price in GHS; undefined for no style or "Other style". */
export function stylePrice(name: string | undefined, styles: readonly StyleOption[]): number | undefined {
  const style = styles.find((s) => s.name === name);
  return style ? (startingPrice(style.price) ?? undefined) : undefined;
}

/** "Deep Conditioning + Jumbo Twist", as staff and the client see the booking. */
export function bookingName(service: { slug: string; name: string }, style: string | undefined): string {
  if (!style || style === NO_STYLE) return service.name;
  return service.slug === STYLING_SERVICE ? `${service.name}: ${style}` : `${service.name} + ${style}`;
}
