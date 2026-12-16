/**
 * Add-on services: extras that can only be booked together with a main
 * service (never on their own). Hair Trimming is also free on a client's
 * first visit. Client-safe: used by the booking steps, the service pages,
 * the private booking page and the checkout, so they all follow one rule.
 */
import { depositFor, isPayInFull, type DepositInput } from "./deposits";

export const ADD_ONS: Readonly<Record<string, { firstVisitFree?: boolean }>> = {
  "bentonite-clay": {},
  "hair-trimming": { firstVisitFree: true },
};

/** Badge text shown on add-on services. */
export const ADD_ON_BADGE = "Add-on";
export const FIRST_VISIT_BADGE = "Free first visit";
export const ADD_ON_HELP = "Add-on service: book it together with a main service.";
export const FIRST_VISIT_HELP = "Free for first-time visitors as a welcome bonus.";
/** What the wizard and checkout store as the answer to "Have you visited us before?" */
export const FIRST_TIME_CLIENT = "First-time client";

export function isAddOn(slug: string | null | undefined): boolean {
  return !!slug && Object.hasOwn(ADD_ONS, slug);
}

export function isFirstVisitFree(slug: string | null | undefined): boolean {
  return !!slug && !!ADD_ONS[slug]?.firstVisitFree;
}

/** Main services that can take add-ons: studio hair services (not the online consultation). */
export function takesAddOns(service: { slug: string; category: string }): boolean {
  return service.category === "hair" && !isAddOn(service.slug) && !isPayInFull(service.slug);
}

/**
 * Online payment for the chosen add-ons (whole cedis). A first-visit-free add-on
 * asks nothing online: it is free for a first-time client and paid at the
 * studio otherwise, so the amount never depends on a check made later.
 */
export function addOnsDeposit(addOns: readonly DepositInput[], discountPercent = 0): number {
  return addOns.reduce((sum, a) => sum + (isFirstVisitFree(a.slug) ? 0 : depositFor(a, { discountPercent })), 0);
}

/** "Bentonite Clay Detox and Hair Trimming" */
export function joinNames(names: readonly string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
