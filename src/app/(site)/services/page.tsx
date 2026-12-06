import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/server/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { TreatmentCard } from "@/components/ui/treatment-card";

export const metadata: Metadata = {
  title: "Services | Lovely Fobie Glam & Health Consult",
  description: "Natural hair care, professional makeup artistry and PharmD-led skincare consulting in Ho, Ghana.",
};

interface PageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function ServicesPage({ searchParams }: PageProps) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  const needle = q.toLowerCase();
  const { treatments, pillars } = await getCatalog();
  const results = q
    ? treatments.filter((t) =>
        [t.name, t.shortNote, t.categoryTitle, t.description].some((f) => f.toLowerCase().includes(needle)),
      )
    : [];

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Services" }]} title="Our Services">
        Three specialist pillars under one roof. Pick a treatment to see what is included and what it costs, or see the{" "}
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
              <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {results.map((t) => (
                  <li key={t.slug}>
                    <TreatmentCard treatment={t} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-center text-ink/75">Try &ldquo;hair&rdquo;, &ldquo;bridal&rdquo; or &ldquo;skin&rdquo;, or browse everything below.</p>
            )}
          </div>
        </section>
      )}

      {pillars.map((pillar, i) => (
        <section key={pillar.id} className={`px-5 py-14 lg:px-10 lg:py-20 ${i % 2 ? "bg-mist" : "bg-white"}`}>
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
