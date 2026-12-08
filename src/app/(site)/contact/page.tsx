import { Suspense } from "react";
import type { Metadata } from "next";
import { WhatsAppBookingForm } from "@/components/contact/whatsapp-booking-form";
import { StudioInfoCards } from "@/components/studio-info";
import { PageHeader } from "@/components/ui/page-header";
import { Wave } from "@/components/ui/decor";
import { BUSINESS, GOOGLE_REVIEW_URL, WHATSAPP_URL } from "@/lib/site";
import { PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/ui/icons";
import { getCatalog } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Contact & Appointments | Lovely Fobie Glam & Health Consult",
  description:
    "Book an appointment for natural hair styling, bridal makeup, or PharmD skin consultation at Dave Junction, Ho, Ghana.",
};

export default async function ContactPage() {
  const { treatments } = await getCatalog();
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.address)}`;

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Appointments" }]} title="Book An Appointment">
        Therapeutic natural hair care, flawless artistry and PharmD skin health consultations in Ho.
      </PageHeader>

      <section className="px-5 pb-16 lg:px-10">
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl bg-mist p-12 text-center text-sm font-semibold text-forest">
              Loading booking form…
            </div>
          }
        >
          <WhatsAppBookingForm treatments={treatments} />
        </Suspense>

        <ul className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-3 text-[15px]">
          <li>
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
              <PinIcon /> Open in Google Maps
            </a>
          </li>
          <li>
            <a href={`tel:${BUSINESS.phoneTel}`} className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
              <PhoneIcon /> {BUSINESS.phoneDisplay}
            </a>
          </li>
          <li>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
              <WhatsAppIcon /> Front desk chat
            </a>
          </li>
          <li>
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
              <span aria-hidden className="text-gold">★</span> Review us on Google
            </a>
          </li>
        </ul>
      </section>

      <section className="bg-white">
        <Wave className="-mb-px text-mist" />
        <div className="bg-mist px-5 pb-12 pt-6 lg:px-10">
          <StudioInfoCards showCta={false} />
        </div>
        <Wave flip className="-mt-px text-mist" />
      </section>
    </>
  );
}
