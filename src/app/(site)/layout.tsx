import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { PromoBanner } from "@/components/layout/promo-banner";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FloatingUI } from "@/components/layout/floating-ui";
import { TabBar } from "@/components/layout/tab-bar";
import { BUSINESS } from "@/lib/site";
import { DEFAULT_BOOKING_TEXT, intlDigits, socialLinks, whatsappHref } from "@/lib/site-settings";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { getCatalog } from "@/lib/server/catalog";

/** Public website chrome. The admin dashboard (/admin) has its own layout. */

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { settings } = await getCatalog();
  const { contact, hours } = settings;
  const schema = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: BUSINESS.fullName,
    telephone: `+${intlDigits(contact.phoneDisplay)}`,
    sameAs: socialLinks(contact).map((s) => s.url),
    url: whatsappHref(contact, DEFAULT_BOOKING_TEXT),
    paymentAccepted: "Cash",
    address: { "@type": "PostalAddress", streetAddress: contact.address, addressCountry: "GH" },
    openingHoursSpecification: hours
      .filter((h) => !h.closed)
      .map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.day, description: h.hours })),
  };
  return (
    <SiteSettingsProvider settings={settings}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <PromoBanner />
      <AnnouncementBar announcement={settings.announcement} />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <FloatingUI />
      <TabBar />
      <div aria-hidden className="h-[calc(62px+env(safe-area-inset-bottom))] lg:hidden" />
    </SiteSettingsProvider>
  );
}
