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

/**
 * CORS: native apps ignore it, so this only decides which websites may read
 * the response: this site itself and localhost (Expo web during development).
 */
const ALLOWED = [/^https:\/\/(www\.)?lovelyfobieghc\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/];

function cors(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && ALLOWED.some((re) => re.test(origin))) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}

function siteUrl(request: Request): string {
  return (process.env.SITE_URL ?? "").trim().replace(/\/$/, "") || new URL(request.url).origin;
}

export async function GET(request: Request) {
  const base = siteUrl(request);
  const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`);
  const [catalog, reviews] = await Promise.all([getCatalog(), publishedReviews(6)]);
  const { settings, pillars, products, images } = catalog;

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
    announcementButton: settings.announcement.show ? settings.announcement.buttonLabel || null : null,
    /** Owner-editable photo slots (Studio Desk → Photos), e.g. logo, home-hero, gallery-1 */
    images: Object.fromEntries(
      Object.entries(images).map(([id, img]) => [id, { src: abs(img.src), alt: img.alt, width: img.width ?? null, height: img.height ?? null }]),
    ),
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
    headers: { ...cors(request), "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" },
  });
}

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: cors(request) });
}
