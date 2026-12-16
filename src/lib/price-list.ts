/**
 * The studio's printed price list, transcribed from the two price sheets.
 * Update here when prices change: the /pricing page reads from this file.
 */

import { HAIR_CHARGE_NOTE } from "./deposits";

export interface PriceItem {
  name: string;
  /** Set by priceItemKey(); stable id used by dashboard edits */
  key?: string;
  price: string;
  note?: string;
  /** Clients can add this style to any studio booking (see src/lib/styling.ts) */
  style?: boolean;
}

export interface PriceGroup {
  id: string;
  title: string;
  /** e.g. "Prices start from" when the sheet says so */
  priceLabel?: string;
  items: readonly PriceItem[];
  /** Link to the matching treatment page, when there is one */
  href?: string;
  footnote?: string;
}

export const PRICE_LIST_INTRO = "Our services are for natural hair, relaxed hair and locs.";

export const PRICE_GROUPS: readonly PriceGroup[] = [
  {
    id: "hair-treatments",
    title: "Hair Treatment Services",
    href: "/services/hair",
    items: [
      { name: "Mizani Intense Moisture and Detox", price: "GHS 350" },
      { name: "Aphogee Protein", price: "GHS 300" },
      { name: "Organic Protein", price: "GHS 150" },
      { name: "Scalp Treatment", price: "GHS 150" },
      { name: "Ayurvedic", price: "GHS 300" },
      { name: "Bentonite Clay Detox", price: "GHS 100", note: "Add-on" },
      { name: "Online Hair Consultation", price: "GHS 200", note: "Includes 3 guides" },
    ],
  },
  {
    id: "hair-washing",
    title: "Hair Washing Services",
    priceLabel: "Prices start from",
    href: "/services/hair/wash-and-go",
    items: [
      { name: "Deep Conditioning", price: "GHS 80" },
      { name: "Normal Washing", price: "GHS 60" },
    ],
  },
  {
    id: "protective-styling",
    title: "Styling & Add-ons",
    href: "/services/hair/protective-styling",
    items: [
      { name: "Jumbo Twist", price: "From GHS 20", style: true },
      { name: "Medium Twist with Mousse", price: "GHS 50", style: true },
      { name: "Mini Twist with Mousse", price: "From GHS 60", style: true },
      { name: "Trio Combo Rich Moisture Twist (Medium)", price: "From GHS 70", style: true },
      { name: "Trio Combo Rich Moisture Twist (Mini)", price: "From GHS 80", style: true },
      { name: "Two Big Cornrows with Products", price: "GHS 15", style: true },
      { name: "Two Big Flat Twists with Products", price: "GHS 15", style: true },
      { name: "Simple Bun Styling (No Products)", price: "GHS 10", style: true },
      { name: "Intricate Styling with Products", price: "From GHS 20", style: true },
      { name: "Flat Twist", price: "From GHS 50", style: true },
      { name: "Flat Twist with Trio Combo", price: "From GHS 80", style: true },
      { name: "Mini Braids", price: "From GHS 60", style: true },
      { name: "Cornrows", price: "From GHS 25", style: true },
      { name: "Sexy African Threading", price: "From GHS 80", style: true },
      { name: "Flexi Rod Set", price: "From GHS 100", style: true },
      { name: "Hair Trimming", price: "GHS 15", note: "Add-on · Free first visit" },
    ],
    footnote: HAIR_CHARGE_NOTE,
  },
  {
    id: "bundles",
    title: "Monthly Bundle Subscriptions",
    href: "/services/hair/monthly-bundles",
    items: [
      { name: "Moisture Restoration Bundle (Relaxed Hair)", price: "GHS 500" },
      { name: "Moisture Restoration Bundle (Natural Hair)", price: "GHS 600" },
      { name: "Strength and Repair Bundle (Relaxed Hair)", price: "GHS 450" },
      { name: "Strength and Repair Bundle (Natural Hair)", price: "GHS 500" },
    ],
    footnote:
      "Please unbraid and partially detangle hair with leave-in conditioner before coming. Detangling which exceeds 30 minutes will attract GHS 10 for every 30 minutes.",
  },
  {
    id: "locs",
    title: "Locs Services",
    items: [
      { name: "Consultation Before Installation", price: "GHS 70" },
      { name: "Normal Washing for Locs", price: "GHS 100" },
      { name: "Detox Treatment for Locs", price: "GHS 350", note: "And above" },
    ],
  },
  {
    id: "makeup",
    title: "Makeup Services",
    href: "/services/makeup",
    items: [
      { name: "Barely There", price: "GHS 150" },
      { name: "Soft Glam", price: "GHS 200" },
      { name: "Full Glam", price: "GHS 300" },
    ],
  },
  {
    id: "bridal",
    title: "Luxury Bridal Artistry",
    href: "/services/bridal",
    items: [
      { name: "Traditional Bridal Makeup + Lashes (Regular)", price: "GHS 650" },
      { name: "White Wedding Bridal Makeup (Regular)", price: "GHS 700" },
      { name: "Bridal Makeup Deluxe (Regular / High End)", price: "GHS 1,250 / 4,000" },
      { name: "Bridal Luxury + Trial (Regular / High End)", price: "GHS 1,500 / 5,000" },
    ],
    footnote:
      "See the Luxury Bridal Artistry page for full Regular vs. High-End tiers, bridesmaid/mother rates, travel add-ons, and bridal terms.",
  },
];

/** Stable id for a price list line, e.g. "makeup/soft-glam". */
export function priceItemKey(groupId: string, itemName: string): string {
  const slug = itemName
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${groupId}/${slug}`;
}
