import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";
import { BUSINESS } from "@/lib/site";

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
