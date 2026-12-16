import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";
import { BUSINESS } from "@/lib/site";
import { PUBLIC_SITE_URL } from "@/lib/public-site";
import { DEFAULT_SHARE_IMAGE } from "@/lib/seo";

// Self-hosted Google Fonts (OFL), latin subset, variable weight. See rea-notes.md §3.
const frank = localFont({
  src: [{ path: "./fonts/frank-ruhl-libre-latin.woff2", weight: "300 900", style: "normal" }],
  variable: "--font-frank",
  display: "swap",
});

const raleway = localFont({
  src: [
    { path: "./fonts/raleway-latin.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/raleway-italic-latin.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--font-raleway",
  display: "swap",
});

export const metadata: Metadata = {
  // Lets every page give Google its own www address (canonical) and full
  // links for share previews.
  metadataBase: new URL(PUBLIC_SITE_URL),
  alternates: { canonical: "./" },
  // Share preview (WhatsApp, Facebook) for pages that don't set their own.
  // No title/description here, so each page's own title and description are used.
  openGraph: {
    type: "website",
    siteName: BUSINESS.name,
    locale: "en_GH",
    images: [DEFAULT_SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image" },
  // Lets Google show a big photo beside results (it still decides when).
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  title: `${BUSINESS.name} | Hair, Makeup & Skincare in Ho`,
  description:
    "PharmD-led skincare consultations, natural hair care and professional makeup artistry at Dave Junction, Ho, Volta Region.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${frank.variable} ${raleway.variable}`} suppressHydrationWarning>
      <head>
        {/* Enables scroll-reveal hidden states only when JS runs */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-white focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
