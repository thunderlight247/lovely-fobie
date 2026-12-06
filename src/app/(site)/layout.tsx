import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FloatingUI } from "@/components/layout/floating-ui";
import { BUSINESS, WHATSAPP_URL } from "@/lib/site";

/** Public website chrome. The admin dashboard (/admin) has its own layout. */

const schema = {
  "@context": "https://schema.org",
  "@type": "BeautySalon",
  name: BUSINESS.fullName,
  telephone: BUSINESS.phoneTel,
  sameAs: Object.values(BUSINESS.social).map((s) => s.url),
  url: WHATSAPP_URL,
  paymentAccepted: "Cash",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Dave Junction",
    addressLocality: "Ho",
    addressRegion: "Volta Region",
    addressCountry: "GH",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "20:00",
    },
  ],
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <AnnouncementBar />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <FloatingUI />
    </>
  );
}
