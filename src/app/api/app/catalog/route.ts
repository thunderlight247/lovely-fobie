import { NextResponse } from "next/server";
import { depositFor } from "@/lib/deposits";
import { getCatalog } from "@/lib/server/catalog";
import { publishedReviews } from "@/lib/server/reviews";
import { BUSINESS } from "@/lib/site";

/**
 * GET /api/app/catalog — public, read-only data for the Lovely Fobie mobile app
 * (lovely-fobie-app). Everything here is already public on the website.
 * Prices and deposits are for display only: the server recomputes every
 * amount at checkout (/api/initialize-transaction), so the app can never
 * change what a client pays.
 *
 * Contract version: bump `version` when a field is removed or renamed, and
 * keep the app (src/lib/api.ts) in step.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function siteUrl(request: Request): string {
  return (process.env.SITE_URL ?? "").trim().replace(/\/$/, "") || new URL(request.url).origin;
}

export async function GET(request: Request) {
  const base = siteUrl(request);
  const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`);
  const [catalog, reviews] = await Promise.all([getCatalog(), publishedReviews(6)]);
  const { settings, pillars, products } = catalog;

  const body = {
    version: 1,
    generatedAt: new Date().toISOString(),
    site: { name: BUSINESS.name, url: base },
    contact: {
      phone: settings.contact.phoneDisplay,
      phone2: settings.contact.phone2Display,
      whatsapp: settings.contact.whatsapp,
      address: settings.contact.address,
      instagram: settings.contact.instagram,
      facebook: settings.contact.facebook,
      tiktok: settings.contact.tiktok,
      googleReviewUrl: settings.contact.googleReviewUrl,
      googleProfileUrl: settings.contact.googleProfileUrl,
    },
    announcement: settings.announcement.show ? settings.announcement.text : null,
    hours: settings.hours,
    policies: settings.policies,
    pillars: pillars.map((p) => ({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      blurb: p.blurb,
      priceNote: p.priceNote,
      image: abs(p.images[1] ?? p.images[0]),
      webUrl: `${base}/services/${p.id}`,
      bookUrl: `${base}/book/${p.id}`,
      services: p.treatments.map((t) => ({
        slug: t.slug,
        name: t.name,
        duration: t.duration,
        shortNote: t.shortNote,
        description: t.description,
        benefits: t.benefits,
        suitableFor: t.suitableFor,
        priceGuide: t.priceGuide,
        /** GHS paid online when booking (50% deposit, or full price for the online consultation) */
        payNow: depositFor(t),
        image: abs(t.image),
        bookUrl: `${base}/book/${p.id}/${t.slug}`,
      })),
    })),
    products: products.map((p) => ({
      slug: p.slug,
      name: p.name,
      description: p.description,
      image: abs(p.image),
      price: p.price ?? null,
      inStock: p.inStock !== false,
      featured: !!p.featured,
    })),
    reviews: reviews.map((r) => ({ author: r.author, rating: r.rating, text: r.body, month: r.review_date, service: r.service })),
  };

  return NextResponse.json(body, {
    headers: { ...CORS, "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" },
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
