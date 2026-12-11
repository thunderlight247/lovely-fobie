/**
 * Site-wide content the owner edits in the Studio Desk (Site content page).
 * Defaults come from src/lib/site.ts; saved values live in D1 (site_settings)
 * and are merged in src/lib/server/catalog.ts. Safe for client components.
 */
import { BUSINESS, GOOGLE_REVIEW_URL, HOURS, SALON_POLICIES, WHATSAPP_NUMBER, type HoursRow } from "./site";

export interface ContactSettings {
  phoneDisplay: string;
  phone2Display: string;
  /** WhatsApp number for bookings, as people write it, e.g. "024 056 5892" */
  whatsapp: string;
  address: string;
  momoNumber: string;
  momoName: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  googleReviewUrl: string;
  /** Public Google Business Profile / Maps page, where all reviews can be read */
  googleProfileUrl: string;
}

export interface AnnouncementSettings {
  show: boolean;
  text: string;
  buttonLabel: string;
}

export interface GuideText {
  title: string;
  blurb: string;
  inside: string[];
}

export interface SiteSettings {
  announcement: AnnouncementSettings;
  contact: ContactSettings;
  hours: HoursRow[];
  policies: string[];
}

export const SETTING_KEYS = ["announcement", "contact", "hours", "policies"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const DEFAULT_SETTINGS: SiteSettings = {
  announcement: { show: true, text: "Book your appointment today!", buttonLabel: "Book Now" },
  contact: {
    phoneDisplay: BUSINESS.phoneDisplay,
    phone2Display: BUSINESS.phone2Display,
    whatsapp: `0${WHATSAPP_NUMBER.slice(3)}`,
    address: BUSINESS.address,
    momoNumber: BUSINESS.momo.number,
    momoName: BUSINESS.momo.name,
    instagram: BUSINESS.social.instagram.handle,
    facebook: BUSINESS.social.facebook.handle,
    tiktok: BUSINESS.social.tiktok.handle,
    googleReviewUrl: GOOGLE_REVIEW_URL,
    googleProfileUrl: "https://www.google.com/maps/search/?api=1&query=Lovely%20Fobie%20Glam%20%26%20Health%20Consult%20Ho",
  },
  hours: HOURS.map((h) => ({ ...h })),
  policies: [...SALON_POLICIES],
};

/** Ghana numbers in international digits: "024 056 5892" → "233240565892". */
export function intlDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  return digits;
}

export function telHref(phone: string): string {
  return `tel:+${intlDigits(phone)}`;
}

export function whatsappHref(contact: Pick<ContactSettings, "whatsapp">, text?: string): string {
  const base = `https://wa.me/${intlDigits(contact.whatsapp)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Opening line for WhatsApp support chats (bookings are made on the website). */
export const DEFAULT_BOOKING_TEXT = "Hello Lovely Fobie, I have a question.";

export function socialLinks(c: ContactSettings) {
  return [
    c.instagram && { label: "Instagram", handle: c.instagram, url: `https://www.instagram.com/${c.instagram.replace(/^@/, "")}` },
    c.facebook && { label: "Facebook", handle: c.facebook, url: `https://www.facebook.com/${c.facebook.replace(/^@/, "")}` },
    c.tiktok && { label: "TikTok", handle: c.tiktok, url: `https://www.tiktok.com/@${c.tiktok.replace(/^@/, "")}` },
  ].filter(Boolean) as { label: string; handle: string; url: string }[];
}
