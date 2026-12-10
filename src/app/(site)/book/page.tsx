import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { PageHeader } from "@/components/ui/page-header";
import { bookingData } from "@/lib/server/booking-data";

export const metadata: Metadata = {
  title: "Book An Appointment | Lovely Fobie Glam & Health Consult",
  description: "Book hair care, makeup, bridal makeup or a skincare consultation at Lovely Fobie, Dave Junction, Ho.",
};

export default async function BookPage() {
  const data = await bookingData();
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Book" }]} title="Book An Appointment">
        Choose your service, answer a few quick questions, and pay 50% to secure your appointment.
      </PageHeader>
      <section className="px-5 pb-16 lg:px-10">
        <Suspense fallback={<p className="text-center text-sm text-forest">Loading…</p>}>
          <BookingWizard {...data} />
        </Suspense>
      </section>
    </>
  );
}
