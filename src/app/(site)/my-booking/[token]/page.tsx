import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { MyBooking, type MyBookingService } from "@/components/booking/my-booking";
import { canChooseOnline } from "@/lib/booking-selection";
import { findPromo } from "@/lib/promo";
import { DEFAULT_BOOKING_TEXT, whatsappHref } from "@/lib/site-settings";
import { styleOptions } from "@/lib/styling";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";
import { clientReviewFor, currentSelection, editState, findBookingByToken, publicName } from "@/lib/server/booking-manage";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Your Booking | Lovely Fobie",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

/** The client's private booking page, reached from the link in their confirmation. */
export default async function MyBookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDb();
  const booking = db ? await findBookingByToken(db, token) : null;
  const { treatments, pillars, priceGroups, settings } = await getCatalog();

  if (!booking) {
    return (
      <>
        <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Your Booking" }]} title="Link Not Active">
          This booking link has expired or was replaced. Message us on WhatsApp and we will help you.
        </PageHeader>
        <div className="px-5 pb-16 text-center">
          <a href={whatsappHref(settings.contact, DEFAULT_BOOKING_TEXT)} target="_blank" rel="noopener noreferrer" className="btn-primary px-8 py-3.5">
            Message Us On WhatsApp
          </a>
        </div>
      </>
    );
  }

  const [selection, review] = await Promise.all([currentSelection(booking), clientReviewFor(db!, booking.id)]);
  const state = editState(booking);
  const promo = findPromo(booking.promo);
  const services: MyBookingService[] = treatments.filter(canChooseOnline).map((t) => ({
    slug: t.slug,
    name: t.name,
    category: t.category,
    categoryTitle: pillars.find((p) => p.id === t.category)?.title ?? t.categoryTitle,
    priceGuide: t.priceGuide,
    depositAmount: t.depositAmount,
    basePrice: t.basePrice,
  }));
  const firstName = booking.client_name.split(" ")[0];

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Your Booking" }]} title={`Hello, ${firstName}`}>
        This is your private booking page. Keep the link to yourself: anyone with it can change your services.
      </PageHeader>
      <section className="px-5 pb-16 lg:px-10">
        <MyBooking
          token={token}
          booking={{
            serviceName: booking.service_name,
            date: booking.preferred_date,
            time: booking.preferred_time,
            status: booking.status,
            depositPaid: booking.deposit_paid ?? 0,
            discountPercent: booking.discount_percent ?? 0,
            promoName: promo?.name ?? null,
          }}
          selection={selection}
          edit={state}
          services={services}
          styles={styleOptions(priceGroups)}
          review={
            review
              ? { rating: review.rating, body: review.body, author: review.author, visible: review.visible === 1 }
              : null
          }
          suggestedName={publicName(booking.client_name)}
          googleReviewUrl={settings.contact.googleReviewUrl || null}
          whatsappUrl={whatsappHref(settings.contact, "Hello Lovely Fobie, I have a question about my booking.")}
        />
      </section>
    </>
  );
}
