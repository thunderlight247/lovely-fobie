import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { WaitlistForm } from "@/components/booking/waitlist-form";
import { getCatalog } from "@/lib/server/catalog";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Waiting List | Lovely Fobie Glam & Health Consult",
  description: "Not sure of your day yet? Join the Lovely Fobie waiting list in Ho and we will text you when a slot opens.",
};

export default async function WaitlistPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { treatments, pillars } = await getCatalog();
  const { service } = await searchParams;
  const services = treatments.map((t) => ({ slug: t.slug, name: t.name, group: pillars.find((p) => p.id === t.category)?.title ?? "" }));
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Book", href: "/book" }, { label: "Waiting List" }]} title="Join The Waiting List">
        Not sure of your day or time yet? Leave your details and we will text you when a slot opens up from a cancellation or a free
        time.
      </PageHeader>
      <section className="px-5 pb-16 lg:px-10">
        <div className="mx-auto max-w-2xl bg-white p-5 shadow-[0_6px_30px_rgb(61_90_77/0.14)] sm:p-9">
          <WaitlistForm services={services} initialService={services.some((s) => s.slug === service) ? service : undefined} />
        </div>
      </section>
    </>
  );
}
