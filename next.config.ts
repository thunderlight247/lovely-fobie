import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/**
 * Security headers for every response. The CSP allows inline scripts/styles
 * because Next.js streams its page data inline; everything else must come
 * from this site.
 */
const SECURITY_HEADERS = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "media-src 'self'",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; "),
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // The Studio Desk is private: never indexed, never cached by browsers/proxies.
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      { source: "/guides/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // A client's private booking page: never indexed or cached.
      {
        source: "/my-booking/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
  async redirects() {
    // lovelyfobieghc.com (no www) sends visitors to the www address, so Google
    // lists each page once. /api is left alone on purpose: the Paystack
    // webhook, the reminder cron and the mobile app may call the bare domain,
    // and a redirect would break their POST requests.
    const BARE_HOST = [{ type: "host" as const, value: "lovelyfobieghc.com" }];
    return [
      { source: "/", has: BARE_HOST, destination: "https://www.lovelyfobieghc.com/", permanent: true },
      { source: "/:path((?!api/).+)", has: BARE_HOST, destination: "https://www.lovelyfobieghc.com/:path", permanent: true },
      // Bridal moved from Makeup into its own category.
      { source: "/services/makeup/bridal-package", destination: "/services/bridal", permanent: true },
      // "Hair Guides" became the Online Consultation (the guides come with it).
      { source: "/guides", destination: "/online-consultation", permanent: true },
    ];
  },
};

export default async function config(phase: string): Promise<NextConfig> {
  // Gives `next dev` a local copy of the Cloudflare bindings (D1, R2).
  // Only in dev: production builds must not start the simulator.
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    const { initOpenNextCloudflareForDev } = await import("@opennextjs/cloudflare");
    await initOpenNextCloudflareForDev();
  }
  return nextConfig;
}
