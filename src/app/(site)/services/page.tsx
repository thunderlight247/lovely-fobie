import type { Metadata } from "next";
import { ServiceBadges } from "@/components/ui/service-badges";
import { isAddOn } from "@/lib/add-ons";
import Image from "@/components/ui/image";
import Link from "next/link";
import type { Treatment } from "@/lib/site";
import { getCatalog } from "@/lib/server/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Services | Lovely Fobie Glam & Health Consult",
  description: "Natural hair care, makeup, bridal makeup and PharmD-led skincare consultations at Lovely Fobie, Dave Junction, Ho.",
};

interface PageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

function CleanServiceCard({ treatment }: { treatment: Treatment }) {
  const detailHref = `/services/${treatment.category}/${treatment.slug}`;
  const bookHref = `/book/${treatment.category}/${treatment.slug}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden bg-mist">
      <Link href={detailHref} className="relative block aspect-[4/3] w-full overflow-hidden bg-ink/10">
        <Image
          src={treatment.image}
          alt={treatment.name}
          fill
          sizes="(min-width:1024px) 640px, (min-width:768px) 50vw, 100vw"
          className="object-cover object-[50%_22%] transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <span
          aria-hidden
          className="absolute inset-0 bg-black/30 transition-colors duration-300 group-hover:bg-black/40"
        />
        <ServiceBadges slug={treatment.slug} overlay className="absolute left-3 top-3" />
        <span className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <h3 className="font-serif text-xl uppercase tracking-[0.18em] text-white drop-shadow-[0_2px_8px_rgb(0_0_0/0.45)] sm:text-2xl">
            {treatment.name}
          </h3>
        </span>
      </Link>

      <div className="flex flex-1 flex-col items-center justify-between px-6 py-9 text-center sm:px-10 sm:py-11">
        <p className="max-w-[420px] text-[15px] leading-relaxed text-ink/85">
          {treatment.shortNote}
        </p>
        <Link
          href={bookHref}
          className="mt-6 inline-flex items-center justify-center border border-ink/55 px-8 py-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-ink transition-colors hover:border-forest hover:bg-forest hover:text-white"
        >
          {isAddOn(treatment.slug) ? "Add To A Booking" : "Book Now"}
        </Link>
      </div>
    </article>
  );
}

export default async function ServicesPage({ searchParams }: PageProps) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  const needle = q.toLowerCase();
  const { treatments, pillars } = await getCatalog();

  const visiblePillars = pillars.filter((p) => p.id !== "skin");
  const searchableTreatments = treatments.filter((t) => t.category !== "skin");

  const results = q
    ? searchableTreatments.filter((t) =>
        [t.name, t.shortNote, t.categoryTitle, t.description].some((f) => f.toLowerCase().includes(needle)),
      )
    : [];

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Services" }]} title="Our Services">
        Hair care and professional makeup artistry under one roof. Click any service to explore what is included, or see
        the{" "}
        <Link href="/pricing" className="font-semibold text-forest underline underline-offset-4">
          full price list
        </Link>
        .
      </PageHeader>

      {q && (
        <section className="px-5 pb-14 lg:px-10">
          <div className="mx-auto max-w-[1300px]">
            <h2 className="text-center text-[30px]">
              {results.length} {results.length === 1 ? "result" : "results"} for &ldquo;{q}&rdquo;
            </h2>
            {results.length > 0 ? (
              <ul className="mt-8 grid gap-4 md:grid-cols-2">
                {results.map((t) => (
                  <li key={t.slug}>
                    <CleanServiceCard treatment={t} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-center text-ink/75">
                Try &ldquo;hair&rdquo;, &ldquo;wash&rdquo;, &ldquo;twists&rdquo; or &ldquo;bridal&rdquo;, or browse
                everything below.
              </p>
            )}
          </div>
        </section>
      )}

      {visiblePillars.map((pillar, i) => (
        <section
          key={pillar.id}
          className={`bg-white px-5 py-14 lg:px-10 lg:py-20 ${i > 0 ? "border-t border-line/50" : ""}`}
        >
          <div className="mx-auto max-w-[1300px]">
            <Reveal className="flex flex-col items-center text-center">
              <p className="eyebrow">{pillar.badge}</p>
              <h2 className="section-title mt-2">{pillar.title}</h2>
              <p className="mt-3 max-w-2xl leading-relaxed text-ink/85">{pillar.blurb}</p>
              <Link
                href={`/services/${pillar.id}`}
                className="mt-4 text-[15px] font-semibold text-forest underline underline-offset-4 hover:text-ink"
              >
                View {pillar.title.toLowerCase()}
              </Link>
            </Reveal>
            <ul className="mt-10 grid gap-4 md:grid-cols-2 md:gap-2">
              {pillar.treatments.map((t, j) => (
                <li key={t.slug} className="h-full">
                  <Reveal order={j % 2} className="h-full">
                    <CleanServiceCard treatment={t} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}

      {/*
        PharmD Supervised — Skincare Consulting & Retail (commented out for future use)
        {(() => {
          const skinPillar = pillars.find((p) => p.id === "skin");
          if (!skinPillar) return null;
          return (
            <section key={skinPillar.id} className="bg-white px-5 py-14 lg:px-10 lg:py-20">
              <div className="mx-auto max-w-[1300px]">
                <Reveal className="flex flex-col items-center text-center">
                  <p className="eyebrow">{skinPillar.badge}</p>
                  <h2 className="section-title mt-2">{skinPillar.title}</h2>
                  <p className="mt-3 max-w-2xl leading-relaxed text-ink/85">{skinPillar.blurb}</p>
                  <Link
                    href={`/services/${skinPillar.id}`}
                    className="mt-4 text-[15px] font-semibold text-forest underline underline-offset-4 hover:text-ink"
                  >
                    View {skinPillar.title.toLowerCase()}
                  </Link>
                </Reveal>
                <ul className="mt-10 grid gap-4 md:grid-cols-2 md:gap-2">
                  {skinPillar.treatments.map((t, j) => (
                    <li key={t.slug} className="h-full">
                      <Reveal order={j % 2} className="h-full">
                        <CleanServiceCard treatment={t} />
                      </Reveal>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })()}
      */}
    </>
  );
}
