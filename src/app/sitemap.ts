import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/server/catalog";
import { PUBLIC_SITE_URL } from "@/lib/public-site";

/**
 * /sitemap.xml for Google Search Console.
 *
 * Lists the public pages plus every visible service category and service,
 * read from the catalog (so services added or hidden in the Studio Desk show
 * up here on the next request). Products have no pages of their own; they are
 * all on /products.
 *
 * Left out on purpose: the Studio Desk (/admin), private booking, guide and
 * consultation-video links (/my-booking, /guides/access, /watch) and the API.
 */
const STATIC_PAGES: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/home", priority: 0.9, changeFrequency: "weekly" },
  { path: "/services", priority: 0.9, changeFrequency: "weekly" },
  { path: "/book", priority: 0.9, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.8, changeFrequency: "weekly" },
  { path: "/products", priority: 0.8, changeFrequency: "weekly" },
  { path: "/gallery", priority: 0.7, changeFrequency: "weekly" },
  { path: "/online-consultation", priority: 0.7, changeFrequency: "monthly" },
  { path: "/how-to-book", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/book/waitlist", priority: 0.4, changeFrequency: "monthly" },
  { path: "/refunds", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/cookies", priority: 0.2, changeFrequency: "yearly" },
  { path: "/accessibility", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { pillars, treatments } = await getCatalog();
  const url = (path: string) => `${PUBLIC_SITE_URL}${path === "/" ? "" : path}`;

  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: url(p.path),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  const visibleCategories = new Set(treatments.map((t) => t.category));
  for (const pillar of pillars) {
    if (!visibleCategories.has(pillar.id)) continue;
    pages.push({ url: url(`/services/${pillar.id}`), changeFrequency: "weekly", priority: 0.8 });
  }
  for (const t of treatments) {
    pages.push({ url: url(`/services/${t.category}/${t.slug}`), changeFrequency: "monthly", priority: 0.7 });
  }

  // No duplicates if a slug ever matches a fixed page.
  const seen = new Set<string>();
  return pages.filter((p) => (seen.has(p.url) ? false : (seen.add(p.url), true)));
}
