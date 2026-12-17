import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { PageHeader } from "@/components/ui/page-header";
import { TREATMENTS } from "@/lib/site";
import { getCatalog } from "@/lib/server/catalog";
import { bookingData } from "@/lib/server/booking-data";
import { MAIN_HOME_PATH } from "@/lib/paths";

interface PageProps {
  params: Promise<{ category: string; slug: string }>;
}

export function generateStaticParams() {
  return TREATMENTS.map((t) => ({ category: t.category, slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const t = (await getCatalog()).treatments.find((x) => x.slug === slug);
  return {
    title: t ? `Book ${t.name} | Lovely Fobie Glam & Health Consult` : "Book An Appointment",
    description: t ? `Book ${t.name} online at Lovely Fobie, Dave Junction, Ho. ${t.shortNote}` : undefined,
  };
}

export default async function BookServicePage({ params }: PageProps) {
  const { category, slug } = await params;
  const data = await bookingData();
  const service = data.services.find((s) => s.slug === slug);
  const pillar = data.categories.find((c) => c.id === category);
  if (!service || !pillar || service.category !== pillar.id) notFound();
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Home", href: MAIN_HOME_PATH },
          { label: pillar.title, href: `/services/${pillar.id}` },
          { label: service.name, href: `/services/${pillar.id}/${service.slug}` },
          { label: "Book" },
        ]}
        title={`Book ${service.name}`}
      >
        Just a few quick questions about your {service.name.toLowerCase()} appointment.
      </PageHeader>
      <section className="px-5 pb-16 lg:px-10">
        <Suspense fallback={<p className="text-center text-sm text-forest">Loading…</p>}>
          <BookingWizard {...data} initialService={service.slug} />
        </Suspense>
      </section>
    </>
  );
}
