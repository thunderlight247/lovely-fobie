import type { MetadataRoute } from "next";
import { PUBLIC_SITE_URL } from "@/lib/public-site";

/**
 * /robots.txt. Cloudflare's managed robots.txt (content signals for AI
 * crawlers) is added on top of this by Cloudflare, so this file only holds
 * the site's own rules: keep the Studio Desk and API out of search, and point
 * crawlers at the sitemap.
 *
 * Private client links (/my-booking, /watch, /guides/access) stay crawlable
 * on purpose: those pages send "noindex", and Google can only see that if it
 * is allowed to fetch them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: `${PUBLIC_SITE_URL}/sitemap.xml`,
  };
}
