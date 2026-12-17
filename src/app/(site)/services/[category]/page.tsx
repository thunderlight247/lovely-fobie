import type { Metadata } from "next";
import Image from "@/components/ui/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PILLARS, getPillarById, type PillarId } from "@/lib/site";
import { getCatalog } from "@/lib/server/catalog";
import { Wave, WordTexture } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";
import { TreatmentCard } from "@/components/ui/treatment-card";
import { BridalDetails } from "@/components/services/bridal-details";
import { whatsappHref } from "@/lib/site-settings";
import { pagePhoto } from "@/lib/seo";
import { HairTreatmentGuide, SkinProductNote } from "@/components/booking/care-guides";
import { skinProductPicks } from "@/lib/care-guide";
import { MAIN_HOME_PATH } from "@/lib/paths";

interface PageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return PILLARS.map((p) => ({ category: p.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const pillar = getPillarById((await params).category as PillarId);
  if (!pillar) return { title: "Service Not Found" };
  return {
    title: `${pillar.title} | Lovely Fobie Glam & Health Consult`,
    description: pillar.blurb,
    ...pagePhoto((await getCatalog()).pillars.find((p) => p.id === pillar.id)?.images[1] ?? pillar.images[1], pillar.title),
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const category = (await params).category;
  const { pillars, settings, products } = await getCatalog();
  const pillar = pillars.find((p) => p.id === category);
  if (!pillar) notFound();

  return (
    <>
      {/* Plum hero with word texture, image right */}
      <section className="relative overflow-hidden bg-forest text-white">
        <WordTexture className="absolute inset-0 text-white/[0.07]" />
        <div className="relative mx-auto grid max-w-[1300px] items-center gap-6 px-5 pb-4 pt-5 lg:grid-cols-2 lg:gap-10 lg:px-10 lg:pb-6 lg:pt-16">
          <Reveal className="text-center">
            <nav aria-label="Breadcrumb" className="text-sm text-white/70">
              <Link href={MAIN_HOME_PATH} className="hover:text-white">Home</Link>
              <span aria-hidden> / </span>
              <Link href="/services" className="hover:text-white">Services</Link>
              <span aria-hidden> / </span>
              <span aria-current="page" className="text-white">{pillar.title}</span>
            </nav>
            <h1 className="section-title mt-3 lg:mt-5">{pillar.title}</h1>
            <p className="mt-2 text-lg font-bold text-white/90">{pillar.subtitle}</p>
            <p className="mx-auto mt-4 max-w-lg leading-relaxed text-white/85">{pillar.blurb}</p>
            {pillar.treatments.length > 0 && (
              <Link href={`/book/${pillar.id}`} className="btn-primary mt-6 w-full max-w-[300px] lg:mt-8">
                {pillar.id === "training" ? "Register For A Course" : `Book A ${pillar.id === "skin" ? "Consultation" : "Session"}`}
              </Link>
            )}
          </Reveal>
          {/* On phones the photo comes first: an instant overview of the service */}
          <div className="relative order-first mx-auto aspect-[16/10] w-full max-w-[560px] bg-white p-2 shadow-2xl lg:order-none lg:aspect-[4/3] lg:p-3">
            <div className="relative h-full w-full overflow-hidden">
              <Image src={pillar.images[1]} alt="" fill priority sizes="(min-width:1024px) 560px, 90vw" className="object-cover" />
            </div>
          </div>
        </div>
        <Wave className="relative -mb-px text-white" />
      </section>

      <section className="bg-white px-5 pb-20 pt-6 lg:px-10">
        <div className="mx-auto max-w-[1300px]">
          <p className="text-center text-sm font-semibold text-forest">{pillar.priceNote}</p>
          {pillar.id === "hair" && (
            <HairTreatmentGuide services={pillar.treatments} className="mx-auto mt-8 max-w-3xl" />
          )}
          {pillar.id === "skin" && <SkinProductNote products={skinProductPicks(products)} className="mx-auto mt-8 max-w-3xl" />}
          {pillar.treatments.length === 0 && (
            <div className="mx-auto mt-8 max-w-xl rounded-[6px] bg-mist p-8 text-center">
              <h2 className="text-[26px] leading-tight">Courses Coming Soon</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink/80">
                We are preparing our {pillar.title.toLowerCase()} courses. Message us to be the first to know when registration
                opens.
              </p>
              <a
                href={whatsappHref(settings.contact, `Hello Lovely Fobie, I am interested in your ${pillar.title.toLowerCase()} courses.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-6 w-full max-w-[300px] py-3"
              >
                Ask About Courses
              </a>
            </div>
          )}
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {pillar.treatments.map((t, i) => (
              <li key={t.slug}>
                <Reveal order={i} className="h-full">
                  <TreatmentCard treatment={t} />
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {pillar.id === "bridal" && <BridalDetails />}

      <section className="bg-white px-5 pb-20 pt-6 lg:px-10">
        <div className="mx-auto max-w-[1300px]">
          <div className="mt-10 text-center">
            <p className="eyebrow">Explore other pillars</p>
            <div className="mt-4 flex flex-wrap justify-center gap-4">
              {pillars.filter((p) => p.id !== pillar.id).map((p) => (
                <Link
                  key={p.id}
                  href={`/services/${p.id}`}
                  className="rounded-[4px] border border-line bg-mist px-6 py-3 text-[15px] font-semibold transition-colors hover:border-forest hover:text-forest"
                >
                  {p.title}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
