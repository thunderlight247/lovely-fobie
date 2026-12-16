import type { Metadata } from "next";
import { BUSINESS } from "@/lib/site";
import { PUBLIC_SITE_URL } from "@/lib/public-site";

/** The share/search preview photo used when a page has none of its own. */
export const DEFAULT_SHARE_IMAGE = { url: "/images/lf/eb-group-green.jpg", width: 1600, height: 960, alt: "Women with healthy natural hair" };

/**
 * Share preview (WhatsApp, Facebook) and the main photo Google can show
 * beside a page in search. A page that sets openGraph replaces the site-wide
 * one, so the site name and type are repeated here.
 */
export function pagePhoto(src: string | undefined | null, alt: string): Pick<Metadata, "openGraph" | "twitter"> {
  const image = src ? { url: src, alt } : DEFAULT_SHARE_IMAGE;
  return {
    openGraph: { type: "website", siteName: BUSINESS.name, locale: "en_GH", images: [image] },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}

/** A full https://www… address for a site path (structured data needs full links). */
export function absoluteUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${PUBLIC_SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
