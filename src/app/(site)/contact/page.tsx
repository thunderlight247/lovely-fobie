import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { StudioInfoCards } from "@/components/studio-info";
import { PageHeader } from "@/components/ui/page-header";
import { Wave } from "@/components/ui/decor";
import { DEFAULT_BOOKING_TEXT, telHref, whatsappHref } from "@/lib/site-settings";
import { PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/ui/icons";
import { getCatalog } from "@/lib/server/catalog";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Contact & Appointments | Lovely Fobie Glam & Health Consult",
  description:
    "Book an appointment for natural hair styling, bridal makeup, or PharmD skin consultation at Dave Junction, Ho, Ghana.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; status?: string; reference?: string }>;
}) {
  // Older links (/contact?service=…) and in-flight Paystack returns go to the booking steps.
  const { service, status, reference } = await searchParams;
  if (status === "deposit_return" && reference) {
    redirect(`/book?status=deposit_return&reference=${encodeURIComponent(reference)}`);
  }
  if (service) {
    const { treatments } = await getCatalog();
    const t = treatments.find((x) => x.name === service || x.slug === service);
    redirect(t ? `/book/${t.category}/${t.slug}` : "/book");
  }
  const { contact } = (await getCatalog()).settings;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`;

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Contact" }]} title="Contact & Visit Us">
        Therapeutic natural hair care, flawless artistry and PharmD skin health consultations in Ho.
      </PageHeader>

      <section className="px-5 pb-16 lg:px-10">
        <div className="mx-auto max-w-3xl bg-white p-8 text-center shadow-[0_6px_30px_rgb(61_90_77/0.14)] sm:p-10">
          <h2 className="text-[30px] leading-tight sm:text-[34px]">Ready To Book?</h2>
          <p className="mx-auto mt-3 max-w-lg text-[16px] leading-relaxed text-ink/80">
            Answer a few quick questions about the service you want, then send your booking to our front desk on
            WhatsApp or secure your slot with a deposit.
          </p>
          <Link href="/book" className="btn-primary mt-6 w-full max-w-[320px] py-4">
            Book An Appointment
          </Link>
        </div>

        <ul className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-3 text-[15px]">
          <li>
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
              <PinIcon /> Open in Google Maps
            </a>
          </li>
          <li>
            <a href={telHref(contact.phoneDisplay)} className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
              <PhoneIcon /> {contact.phoneDisplay}
            </a>
          </li>
          <li>
            <a href={whatsappHref(contact, DEFAULT_BOOKING_TEXT)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
              <WhatsAppIcon /> Front desk chat
            </a>
          </li>
          <li>
            <a href={contact.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-[4px] bg-mist px-4 py-2.5 hover:text-forest">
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
