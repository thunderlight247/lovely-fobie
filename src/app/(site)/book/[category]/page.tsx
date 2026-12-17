import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { PageHeader } from "@/components/ui/page-header";
import { PILLARS, type PillarId } from "@/lib/site";
import { bookingData } from "@/lib/server/booking-data";
import { MAIN_HOME_PATH } from "@/lib/paths";

interface PageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return PILLARS.map((p) => ({ category: p.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  const pillar = PILLARS.find((p) => p.id === category);
  return {
    title: pillar ? `Book ${pillar.title} | Lovely Fobie Glam & Health Consult` : "Book An Appointment",
    description: pillar
      ? `Book ${pillar.title.toLowerCase()} online at Lovely Fobie, Dave Junction, Ho. Pay a 50% deposit by Mobile Money or card.`
      : undefined,
  };
}

export default async function BookCategoryPage({ params }: PageProps) {
  const { category } = await params;
  const data = await bookingData();
  const pillar = data.categories.find((c) => c.id === category);
  if (!pillar) notFound();
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Home", href: MAIN_HOME_PATH },
          { label: pillar.title, href: `/services/${pillar.id}` },
          { label: "Book" },
        ]}
        title={`Book ${pillar.title}`}
      >
        Choose your service, answer a few quick questions, and send your booking to our front desk.
      </PageHeader>
      <section className="px-5 pb-16 lg:px-10">
        <Suspense fallback={<p className="text-center text-sm text-forest">Loading…</p>}>
          <BookingWizard {...data} initialCategory={pillar.id as PillarId} />
        </Suspense>
      </section>
    </>
  );
}
