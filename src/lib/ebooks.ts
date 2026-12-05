import { WHATSAPP_NUMBER } from "./site";

/** Lovely Fobie's own hair-care guides. Requested through WhatsApp. */
export interface Ebook {
  slug: string;
  title: string;
  pages: number;
  cover: string;
  blurb: string;
  inside: readonly string[];
}

export const EBOOKS: readonly Ebook[] = [
  {
    slug: "healthy-hair-routine",
    title: "Healthy Hair Routine Brochure",
    pages: 12,
    cover: "/images/lf/ebook-routine.jpg",
    blurb: "A step-by-step wash-day guide: what to do before, during and after washing, and how to care for hair in protective styles.",
    inside: ["Pre-poo, detangling and scalp care", "Shampoo, condition and deep condition", "Protective styles that protect your ends"],
  },
  {
    slug: "30-day-challenge",
    title: "30-Day Healthy Hair Challenge",
    pages: 20,
    cover: "/images/lf/ebook-challenge.jpg",
    blurb: "Four themed weeks of small daily actions, from goal-setting and moisture to protection and long-term habits.",
    inside: ["Daily actions with journal space", "Nutrition and hydration for healthy hair", "Your healthy hair promise and next steps"],
  },
  {
    slug: "haircare-journal",
    title: "The Lovely Haircare Journal",
    pages: 12,
    cover: "/images/lf/ebook-journal.jpg",
    blurb: "Your daily companion for the challenge: track your hair, scalp, water and wins, then see your 30-day transformation.",
    inside: ["Daily journal template", "Weekly review pages", "Certificate of completion"],
  },
];

export function ebookRequestUrl(ebook: Ebook): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello Lovely Fobie! I would like a copy of the "${ebook.title}" guide.`,
  )}`;
}
