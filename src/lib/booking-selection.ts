/**
 * What a booking is for: one or more services, plus an optional style. Clients
 * can change this from their private booking page until the booking closes.
 * Client-safe (used by the booking page and the server).
 */
import { STYLING_SERVICE, isPayInFull, servicePrice, type DepositInput } from "./deposits";
import { NO_STYLE, OTHER_STYLE, canAddStyling, stylePrice, type StyleOption } from "./styling";
import { isAddOn, isFirstVisitFree, joinNames, takesAddOns } from "./add-ons";

/** Main services first, add-ons after them, so the first service is always a main one. */
export function orderServices(slugs: readonly string[]): string[] {
  return [...slugs.filter((s) => !isAddOn(s)), ...slugs.filter((s) => isAddOn(s))];
}

/** Why this list can't be saved because of add-on rules, or null when it can. */
export function addOnProblem(slugs: readonly string[], services: readonly { slug: string; name: string; category: string }[]): string | null {
  const addOns = slugs.filter((s) => isAddOn(s));
  if (!addOns.length) return null;
  const names = addOns.map((slug) => services.find((s) => s.slug === slug)?.name ?? slug);
  const mains = slugs.filter((s) => !isAddOn(s)).map((slug) => services.find((s) => s.slug === slug));
  if (!mains.length) {
    return `${joinNames(names)} ${names.length > 1 ? "are add-ons" : "is an add-on"}, so ${names.length > 1 ? "they" : "it"} can't be booked alone. Please keep at least one main service.`;
  }
  if (!mains.some((m) => m && takesAddOns(m))) {
    return `${joinNames(names)} can only be added to a studio hair service. Please add a hair service or remove ${names.length > 1 ? "them" : "it"}.`;
  }
  return null;
}

export interface BookingSelection {
  /** Treatment slugs, the first is the main service */
  services: string[];
  /** A style from the price list, OTHER_STYLE, or empty */
  style?: string;
}

export const MAX_SERVICES = 4;

export interface SelectableService extends DepositInput {
  name: string;
  category: string;
}

/** Services a client may switch to or add online (not the paid-in-full online consultation). */
export function canChooseOnline(service: { slug: string }): boolean {
  return !isPayInFull(service.slug);
}

/** "Deep Conditioning + Silk Press + Jumbo Twist", as staff and the client see the booking. */
export function selectionName(sel: BookingSelection, services: readonly { slug: string; name: string }[]): string {
  const names = sel.services.map((slug) => services.find((s) => s.slug === slug)?.name ?? slug);
  const style = sel.style && sel.style !== NO_STYLE ? sel.style : "";
  if (!style) return names.join(" + ");
  if (sel.services[0] === STYLING_SERVICE) return [`${names[0]}: ${style}`, ...names.slice(1)].join(" + ");
  return [...names, style].join(" + ");
}

/** Reads the stored selection (JSON), or null when it is missing or broken. */
export function parseSelection(raw: string | null | undefined): BookingSelection | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (typeof v !== "object" || v === null) return null;
    const services = (v as { services?: unknown }).services;
    const style = (v as { style?: unknown }).style;
    if (!Array.isArray(services) || !services.length || !services.every((s) => typeof s === "string")) return null;
    return { services: services.slice(0, MAX_SERVICES), style: typeof style === "string" ? style : undefined };
  } catch {
    return null;
  }
}

/**
 * The selection of a booking made before selections were stored: its service,
 * plus the style when the booking name shows one ("Treatment + Style").
 */
export function legacySelection(
  b: { service_slug: string | null; service_name: string },
  services: readonly { slug: string; name: string }[],
  styles: readonly StyleOption[],
): BookingSelection | null {
  if (!b.service_slug) return null;
  const main = services.find((s) => s.slug === b.service_slug);
  let style: string | undefined;
  if (main && b.service_name !== main.name) {
    const rest = b.service_name.startsWith(`${main.name}: `)
      ? b.service_name.slice(main.name.length + 2)
      : b.service_name.startsWith(`${main.name} + `)
        ? b.service_name.slice(main.name.length + 3)
        : "";
    if (rest && (rest === OTHER_STYLE || styles.some((s) => s.name === rest))) style = rest;
  }
  return { services: [b.service_slug], style };
}

export interface SelectionCheck {
  ok: boolean;
  error?: string;
  selection?: BookingSelection;
}

/** Cleans a selection sent by a browser against the live catalogue. */
export function checkSelection(
  input: unknown,
  services: readonly SelectableService[],
  styles: readonly StyleOption[],
): SelectionCheck {
  if (typeof input !== "object" || input === null) return { ok: false, error: "Please choose at least one service." };
  const rawServices = (input as { services?: unknown }).services;
  const rawStyle = (input as { style?: unknown }).style;
  if (!Array.isArray(rawServices) || rawServices.length === 0) return { ok: false, error: "Please choose at least one service." };
  let slugs = [...new Set(rawServices.filter((s): s is string => typeof s === "string"))];
  if (slugs.length === 0) return { ok: false, error: "Please choose at least one service." };
  if (slugs.length > MAX_SERVICES) return { ok: false, error: `You can book up to ${MAX_SERVICES} services in one visit.` };
  for (const slug of slugs) {
    const s = services.find((x) => x.slug === slug);
    if (!s || !canChooseOnline(s)) return { ok: false, error: "One of those services can't be booked here. Please choose again." };
  }
  let style = typeof rawStyle === "string" ? rawStyle.trim().slice(0, 80) : "";
  if (style === NO_STYLE) style = "";
  if (style && style !== OTHER_STYLE && !styles.some((s) => s.name === style)) {
    return { ok: false, error: "That style is no longer on our list. Please choose your styling again." };
  }
  const problem = addOnProblem(slugs, services);
  if (problem) return { ok: false, error: problem };
  slugs = orderServices(slugs);
  const main = services.find((x) => x.slug === slugs[0])!;
  if (style && !slugs.some((slug) => canAddStyling(services.find((x) => x.slug === slug)!))) style = "";
  if (main.slug === STYLING_SERVICE && !style) return { ok: false, error: "Please choose the style for your protective styling." };
  return { ok: true, selection: { services: slugs, style: style || undefined } };
}

export interface SelectionEstimate {
  /** Starting price of everything chosen (GHS, before any discount); null when a price is unknown */
  total: number | null;
  /** After the booking's promotion discount */
  discounted: number | null;
}

/** A guide price: the starting price of each service plus the style. Final prices are set at the studio. */
export function estimateSelection(
  sel: BookingSelection,
  services: readonly SelectableService[],
  styles: readonly StyleOption[],
  discountPercent = 0,
): SelectionEstimate {
  let total = 0;
  for (const slug of sel.services) {
    const s = services.find((x) => x.slug === slug);
    // The styling service is priced by the chosen style.
    if (s?.slug === STYLING_SERVICE && sel.style) continue;
    // Free on a first visit, else paid at the studio: left out of the guide price.
    if (isFirstVisitFree(slug)) continue;
    const price = s ? servicePrice(s) : null;
    if (price === null) return { total: null, discounted: null };
    total += price;
  }
  if (sel.style) {
    const sp = stylePrice(sel.style, styles);
    if (sp === undefined) return { total: null, discounted: null };
    total += sp;
  }
  const discounted = Math.round(total * (100 - discountPercent)) / 100;
  return { total, discounted };
}
