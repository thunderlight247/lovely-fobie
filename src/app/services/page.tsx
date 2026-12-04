import type { Metadata } from "next";
import Link from "next/link";
import { PILLARS } from "@/lib/site";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { TreatmentCard } from "@/components/ui/treatment-card";

export const metadata: Metadata = {
  title: "Services | Lovely Fobie Glam & Health Consult",
  description: "Natural hair care, professional makeup artistry and PharmD-led skincare consulting in Ho, Ghana.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Services" }]} title="Our Services">
        Three specialist pillars under one roof. Pick a treatment to see what is included, how long it takes and the
        price guide.
      </PageHeader>

      {PILLARS.map((pillar, i) => (
        <section key={pillar.id} className={`px-5 py-14 lg:px-10 lg:py-20 ${i % 2 ? "bg-mist" : "bg-white"}`}>
          <div className="mx-auto max-w-[1300px]">
            <Reveal className="flex flex-col items-center text-center">
              <p className="eyebrow">{pillar.badge}</p>
              <h2 className="section-title mt-2">{pillar.title}</h2>
              <p className="mt-3 max-w-2xl leading-relaxed text-ink/85">{pillar.blurb}</p>
              <Link
                href={`/services/${pillar.id}`}
                className="mt-4 text-[15px] font-semibold text-plum underline underline-offset-4 hover:text-ink"
              >
                View {pillar.title.toLowerCase()}
              </Link>
            </Reveal>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {pillar.treatments.map((t, j) => (
                <li key={t.slug}>
                  <Reveal order={j} className="h-full">
                    <TreatmentCard treatment={t} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </>
  );
}
