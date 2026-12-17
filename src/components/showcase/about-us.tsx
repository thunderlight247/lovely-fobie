import Image from "@/components/ui/image";
import Link from "next/link";
import { BUSINESS } from "@/lib/site";
import { Contours } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";
import { siteImage } from "@/lib/server/catalog";

/** About Us with the owner-editable portrait (Studio Desk slot "home-story"). Moved here from the main homepage. */
export async function AboutUs() {
  const story = await siteImage("home-story");
  return (
    <section className="overflow-hidden bg-white px-6 pb-16 pt-6 lg:px-10">
      <div className="mx-auto grid max-w-[1300px] items-center gap-8 lg:grid-cols-[1fr_1fr]">
        <Reveal stagger className="text-center">
          <p className="eyebrow flex flex-wrap justify-center gap-x-2">
            {["Embrace Inner Strength", "Radiate Confidence", "Prioritise Self-Care"].map((t, i) => (
              <span key={t} className="whitespace-nowrap">
                {i > 0 && "· "}
                {t}
              </span>
            ))}
          </p>
          <h2 className="section-title mt-2">About Us</h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[17px] leading-[27px]">
            To integrate luxurious beauty treatments with holistic practices that rejuvenate the body, mind and soul. We are
            dedicated to offering personalized services that help women unwind, refresh, and revitalize, empowering them to
            continue their daily lives with <strong>confidence, strength, and balance.</strong>
          </p>
          <h3 className="mt-7 text-[24px] leading-tight text-forest-deep">Our Services</h3>
          <ul className="mx-auto mt-3 inline-flex flex-col gap-2 text-left text-[17px]">
            {["Makeup", "Hair treatment (natural hair)", "Sales of skincare, haircare and makeup products"].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span aria-hidden className="mt-[9px] size-2 shrink-0 rounded-full bg-forest" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-5 max-w-[560px] text-[15px] leading-[24px] text-ink/75">
            In partnership with {BUSINESS.partner}.
          </p>
          <Link href="/services" className="btn-primary mt-7 w-full max-w-[300px]">
            See Our Services
          </Link>
        </Reveal>
        <Reveal variant="right" order={1} className="relative mx-auto h-[420px] w-full max-w-[560px] sm:h-[520px]">
          <Contours tone="green" className="drift absolute inset-0 h-full w-full object-cover [mask-image:radial-gradient(closest-side,black_60%,transparent)]" />
          <Image
            src={story.src}
            alt={story.alt}
            width={story.width ?? 664}
            height={story.height ?? 631}
            sizes="(min-width:1024px) 340px, 70vw"
            className="absolute bottom-0 left-1/2 h-[94%] w-auto max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_80%,transparent)]"
          />
        </Reveal>
      </div>
    </section>
  );
}
