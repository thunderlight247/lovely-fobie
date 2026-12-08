/**
 * Every price line the owner can edit in the Studio Desk (Prices → Price list):
 * the /pricing sheet plus the bridal tables. Each line has a stable key that
 * dashboard edits are stored under (price_list_settings.item_key).
 */
import { PRICE_GROUPS, priceItemKey } from "./price-list";
import { BRIDAL_ADDONS, BRIDAL_PACKAGES, BRIDAL_TRADITIONAL, BRIDAL_WHITE_WEDDING, type BridalTierRow } from "./bridal";

export interface PriceLine {
  key: string;
  label: string;
  /** Original price text */
  price: string;
}

export interface PriceSection {
  id: string;
  title: string;
  /** Where clients see these prices */
  shownOn: string;
  lines: PriceLine[];
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function bridalTierKey(table: string, service: string, tier: "regular" | "high-end"): string {
  return `${table}/${slug(service)}/${tier}`;
}
export function bridalPackageKey(name: string, tier: string): string {
  return `bridal-packages/${slug(name)}-${slug(tier)}`;
}
export function bridalAddonKey(service: string): string {
  return `bridal-addons/${slug(service)}`;
}

function tierLines(table: string, rows: readonly BridalTierRow[]): PriceLine[] {
  return rows.flatMap((r) => [
    { key: bridalTierKey(table, r.service, "regular"), label: `${r.service} (Regular)`, price: r.regular },
    { key: bridalTierKey(table, r.service, "high-end"), label: `${r.service} (High End)`, price: r.highEnd },
  ]);
}

export const PRICE_SECTIONS: readonly PriceSection[] = [
  ...PRICE_GROUPS.map((g) => ({
    id: g.id,
    title: g.title,
    shownOn: "Price list page",
    lines: g.items.map((i) => ({ key: priceItemKey(g.id, i.name), label: i.name, price: i.price })),
  })),
  {
    id: "bridal-traditional",
    title: "Bridal: Traditional Wedding",
    shownOn: "Bridal makeup page",
    lines: tierLines("bridal-traditional", BRIDAL_TRADITIONAL),
  },
  {
    id: "bridal-white-wedding",
    title: "Bridal: White Wedding",
    shownOn: "Bridal makeup page",
    lines: tierLines("bridal-white-wedding", BRIDAL_WHITE_WEDDING),
  },
  {
    id: "bridal-packages",
    title: "Bridal Packages",
    shownOn: "Bridal makeup page",
    lines: BRIDAL_PACKAGES.map((p) => ({ key: bridalPackageKey(p.name, p.tier), label: `${p.name} (${p.tier})`, price: p.price })),
  },
  {
    id: "bridal-addons",
    title: "Bridal Add-ons",
    shownOn: "Bridal makeup page",
    lines: BRIDAL_ADDONS.map((a) => ({ key: bridalAddonKey(a.service), label: a.service, price: a.price })),
  },
];

export function findPriceSection(id: string): PriceSection | undefined {
  return PRICE_SECTIONS.find((s) => s.id === id);
}
