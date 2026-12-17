import type { Metadata } from "next";
import Image from "@/components/ui/image";
import Link from "next/link";
import { AddOnNote, ServiceBadges } from "@/components/ui/service-badges";
import { isAddOn, isFirstVisitFree } from "@/lib/add-ons";
import { notFound } from "next/navigation";
import { TREATMENTS, getPillarById } from "@/lib/site";
import { whatsappHref } from "@/lib/site-settings";
import { getCatalog } from "@/lib/server/catalog";
import { pagePhoto } from "@/lib/seo";
import { spotVideo } from "@/lib/server/videos";
import { serviceSpot } from "@/lib/video-spots";
import { Wave } from "@/components/ui/decor";
import { CheckIcon, ClockIcon, WhatsAppIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { TreatmentCard } from "@/components/ui/treatment-card";
import { FeatureVideo } from "@/components/ui/video";
import { MAIN_HOME_PATH } from "@/lib/paths";

interface PageProps {
  params: Promise<{ category: string; slug: string }>;
}

export function generateStaticParams() {
  return TREATMENTS.map((t) => ({ category: t.category, slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const slug = (await params).slug;
  const treatment = (await getCatalog()).treatments.find((t) => t.slug === slug);
  if (!treatment) return { title: "Treatment Not Found" };
  return {
    title: `${treatment.name} | Lovely Fobie Glam & Health Consult`,
    description: treatment.shortNote,
    ...pagePhoto(treatment.image, treatment.name),
  };
}

export default async function TreatmentDetailPage({ params }: PageProps) {
  const { category, slug } = await params;
  const { treatments, settings } = await getCatalog();
  const treatment = treatments.find((t) => t.slug === slug);
  if (!treatment || treatment.category !== category) notFound();
  const mine = await spotVideo(serviceSpot(treatment.slug));

  const pillar = getPillarById(treatment.category);
  const related = treatments.filter((t) => t.category === treatment.category && t.slug !== treatment.slug);
  const whatsappInquiryUrl = whatsappHref(
    settings.contact,
    `Hello Lovely Fobie Glam! I am interested in booking: ${treatment.name}. Please let me know the next available slot.`,
  );

  return (
    <>
      <nav aria-label="Breadcrumb" className="bg-mist">
        <ol className="mx-auto flex max-w-[1300px] flex-wrap items-center gap-2 px-5 py-4 text-sm text-[#999] lg:px-10">
          <li><Link href={MAIN_HOME_PATH} className="hover:text-forest">Home</Link></li>
          <li aria-hidden>/</li>
          <li><Link href="/services" className="hover:text-forest">Services</Link></li>
          <li aria-hidden>/</li>
          <li><Link href={`/services/${treatment.category}`} className="hover:text-forest">{treatment.categoryTitle}</Link></li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-ink">{treatment.name}</li>
        </ol>
      </nav>

      <section className="px-5 py-12 lg:px-10 lg:py-16">
        <div className="mx-auto grid max-w-[1300px] gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="lg:sticky lg:top-8 lg:self-start">
            <div className="relative aspect-[4/5] bg-mist p-3 shadow-[0_6px_24px_rgb(61_90_77/0.12)]">
              <div className="relative h-full w-full overflow-hidden">
                <Image src={treatment.image} alt={treatment.name} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
              </div>
            </div>
            {(mine || treatment.video) && (
              <div className="mt-6 bg-mist p-3 shadow-[0_6px_24px_rgb(61_90_77/0.12)]">
                <FeatureVideo
                  src={mine?.src ?? treatment.video ?? ""}
                  poster={mine?.poster ?? treatment.image}
                  label={mine?.title || `${treatment.name} studio video`}
                />
              </div>
            )}
          </div>

          <div>
            <p className="eyebrow">{pillar?.badge}</p>
            <h1 className="mt-2 text-[40px] leading-tight lg:text-[52px]">{treatment.name}</h1>
            <ServiceBadges slug={treatment.slug} className="mt-3" />
            <p className="mt-3 text-lg text-ink/85">{treatment.shortNote}</p>
            <AddOnNote slug={treatment.slug} className="mt-2 rounded-md bg-mist px-3 py-2 text-[14px]" />

            <dl className={`mt-6 grid gap-px overflow-hidden border border-line bg-line ${treatment.duration ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
              {[
                ...(treatment.duration ? [["Duration", treatment.duration]] : []),
                ["Price", treatment.priceGuide],
                isAddOn(treatment.slug)
                  ? ["Booking", isFirstVisitFree(treatment.slug) ? "Add to a main service, nothing to pay online" : "Add to a main service"]
                  : ["Booking deposit", `GHS ${treatment.depositAmount}`],
              ].map(([k, v]) => (
                <div key={k} className="bg-white p-4">
                  <dt className="text-xs uppercase tracking-[0.08em] text-[#969696]">{k}</dt>
                  <dd className="mt-1 text-sm font-semibold text-forest">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={`/book/${treatment.category}/${treatment.slug}`} className="btn-primary flex-1">
                {isAddOn(treatment.slug) ? "Add To A Booking" : "Book This Treatment"}
              </Link>
              <a href={whatsappInquiryUrl} target="_blank" rel="noopener noreferrer" className="btn-light flex-1 border-ink">
                <WhatsAppIcon /> Ask On WhatsApp
              </a>
            </div>

            <p className="mt-10 text-[17px] leading-relaxed">{treatment.description}</p>

            <h2 className="mt-10 text-[28px]">Benefits</h2>
            <ul className="mt-4 space-y-3">
              {treatment.benefits.map((b) => (
                <li key={b} className="flex gap-3 leading-relaxed">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-white">
                    <CheckIcon width={14} height={14} strokeWidth={2.2} />
                  </span>
                  {b}
                </li>
              ))}
            </ul>

            <h2 className="mt-10 text-[28px]">What Happens In Your Session</h2>
            <ol className="mt-4 space-y-3">
              {treatment.steps.map((s, i) => (
                <li key={s} className="flex items-center gap-4 bg-mist p-4">
                  <span className="font-serif text-2xl text-forest">{String(i + 1).padStart(2, "0")}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>

            <div className="mt-10 flex gap-3 border-l-4 border-gold bg-mist p-5">
              <ClockIcon className="mt-0.5 shrink-0 text-forest" />
              <p>
                <strong>Suitable for:</strong> {treatment.suitableFor}
              </p>
            </div>
          </div>
        </div>
      </section>

      {treatment.category === "bridal" && (
        <section className="bg-mist px-5 py-10 text-center lg:px-10">
          <p className="mx-auto max-w-xl text-[16px] leading-relaxed">
            See every bridal price (Regular and High End), packages, add-ons and our bridal terms in one place.
          </p>
          <Link href="/services/bridal#bridal-prices" className="btn-light mt-5 border border-forest/30 px-8 py-3">
            Bridal Prices &amp; Terms
          </Link>
        </section>
      )}

      {related.length > 0 && (
        <section className="bg-white">
          <Wave className="-mb-px text-mist" />
          <div className="bg-mist px-5 pb-20 pt-6 lg:px-10">
            <div className="mx-auto max-w-[1300px]">
              <h2 className="section-title text-center">More {treatment.categoryTitle}</h2>
              <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((t, i) => (
                  <li key={t.slug}>
                    <Reveal order={i} className="h-full">
                      <TreatmentCard treatment={t} />
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Wave flip className="-mt-px text-mist" />
        </section>
      )}
    </>
  );
}
