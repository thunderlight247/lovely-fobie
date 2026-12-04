import Image from "next/image";
import Link from "next/link";
import { PILLARS } from "@/lib/site";
import { Wave, WordTexture } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";

/** Plum band: sticky intro on the left, pillar cards scrolling past on the right. */
export function PillarsBand() {
  return (
    <section id="services" className="relative bg-plum text-white">
      <WordTexture className="text-white/[0.07]" />
      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-5 py-14 lg:grid-cols-[1fr_minmax(0,420px)] lg:gap-20 lg:px-10 lg:py-20">
        <div className="lg:sticky lg:top-24 lg:self-start lg:py-24">
          <Reveal className="mx-auto max-w-[560px] text-center">
            <h2 className="section-title">Three Pillars Of Care</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-white/90 sm:text-lg">
              Hair, makeup and skin, each led by specialists and guided by a Doctor of Pharmacy. Every service starts with
              understanding what your hair or skin actually needs.
            </p>
            <Link href="/services" className="btn-light mt-8 w-full max-w-[300px]">
              View All Services
            </Link>
          </Reveal>
        </div>

        <ul className="space-y-8">
          {PILLARS.map((p, i) => (
            <li key={p.id}>
              <Reveal order={i}>
                <Link href={`/services/${p.id}`} className="group block bg-white p-4 text-ink shadow-xl">
                  <div className="relative aspect-[4/3] overflow-hidden bg-mist">
                    <div aria-hidden className="absolute inset-x-0 bottom-0 h-[38%] bg-lavender/70" />
                    <Image
                      src={p.images[0]}
                      alt=""
                      fill
                      sizes="(min-width:1024px) 420px, 90vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <span className="absolute left-2 top-2 rounded-[4px] bg-white/95 px-2 text-xs uppercase leading-5 tracking-wide">
                      {p.badge}
                    </span>
                  </div>
                  <div className="px-2 pb-2 pt-5 text-center">
                    <h3 className="font-sans text-lg leading-[22px] tracking-[0.02em] transition-colors group-hover:text-ink-soft">
                      {p.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-ink/70">{p.subtitle}</p>
                    <p className="mt-2 text-sm font-semibold text-plum">
                      {p.treatments.length} treatments · {p.priceNote}
                    </p>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
      <Wave className="relative -mb-px text-white" />
    </section>
  );
}
