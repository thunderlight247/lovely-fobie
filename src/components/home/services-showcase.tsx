import Image from "@/components/ui/image";
import { ServiceBadges } from "@/components/ui/service-badges";
import Link from "next/link";
import type { Treatment } from "@/lib/site";
import { Carousel } from "@/components/ui/carousel";
import { Wave, WordTexture } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";
import { siteImage } from "@/lib/server/catalog";

/** Reference e-book block: framed "device" stack, centred intro, framed carousel. */
export async function ServicesShowcase({ treatments }: { treatments: readonly Treatment[] }) {
  const [left, right] = await Promise.all([siteImage("home-treatments-1"), siteImage("home-treatments-2")]);
  return (
    <section className="relative bg-white">
      <Wave className="-mb-px h-16 text-mist sm:h-24" />
      <div className="relative overflow-hidden bg-mist px-6 pb-14 lg:px-10">
        <WordTexture word="GLAM" rows={10} className="absolute left-0 top-0 hidden h-[460px] w-[45%] text-ink/[0.05] lg:block" />
        <div className="relative mx-auto grid max-w-[1300px] items-center gap-10 lg:grid-cols-[380px_1fr]">
          <Reveal variant="left" className="relative mx-auto h-[300px] w-[300px] sm:h-[340px] sm:w-[340px]">
            <Frame src={left.src} alt={left.alt} className="absolute left-0 top-4 w-[62%] -rotate-[9deg]" />
            <Frame src={right.src} alt={right.alt} className="absolute bottom-0 right-2 w-[62%] rotate-[4deg]" />
          </Reveal>
          <Reveal stagger order={1} className="text-center lg:pr-[10%]">
            <h2 className="section-title">Get To Know Our Treatments</h2>
            <p className="mx-auto mt-4 max-w-[640px] text-[17px] leading-[26px]">
              Hair treatments, washing and protective styles for natural hair, relaxed hair and locs, plus makeup and
              PharmD-led skin care. Each treatment page explains what happens in your session and what it costs.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/services" className="btn-primary w-full max-w-[230px]">
                View Services
              </Link>
              <Link href="/pricing" className="btn-light w-full max-w-[230px] border border-forest/30">
                Full Price List
              </Link>
            </div>
          </Reveal>
        </div>

        <div className="relative mx-auto mt-14 max-w-[1220px] sm:px-8">
          <Carousel label="Treatments" slideClassName="w-[46%] sm:w-[31%] lg:w-[calc(25%-18px)]">
            {treatments.map((t) => (
              <Link key={t.slug} href={`/services/${t.category}/${t.slug}`} className="group block text-center">
                <Frame src={t.image} className="mx-auto w-[82%] transition-transform duration-300 group-hover:-translate-y-1" />
                <h3 className="mt-4 font-sans text-[16px] leading-[22px] tracking-[0.02em] group-hover:text-ink-soft">{t.name}</h3>
                <ServiceBadges slug={t.slug} className="mt-1.5 justify-center" />
                <p className="mt-1.5 text-[13px] font-semibold text-forest">{t.priceGuide}</p>
              </Link>
            ))}
          </Carousel>
        </div>
      </div>
    </section>
  );
}

/** Dark rounded bezel, like the tablet mock-ups in the reference. */
function Frame({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  return (
    <div className={`rounded-[14px] bg-[#1c2a23] p-[7px] shadow-[0_12px_24px_rgb(0_0_0/0.25)] ${className}`}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-[8px]">
        <Image src={src} alt={alt} fill sizes="(min-width:1024px) 230px, 40vw" className="object-cover" />
      </div>
    </div>
  );
}
