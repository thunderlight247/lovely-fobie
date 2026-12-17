import type { Metadata } from "next";
import Image from "@/components/ui/image";
import Link from "next/link";
import { BUSINESS } from "@/lib/site";
import { Hero } from "@/components/home/hero";
import { BestSellersBand } from "@/components/home/best-sellers-band";
import { ShopProducts } from "@/components/home/shop-products";
import { VideoFeature } from "@/components/home/video-feature";
import { EbooksSection } from "@/components/home/ebooks-section";
import { ServicesShowcase } from "@/components/home/services-showcase";
import { BookingPaths } from "@/components/home/booking-paths";
import { StudioGallery } from "@/components/home/studio-gallery";
import { ReviewsBand } from "@/components/home/reviews-band";
import { StudioInfoCards } from "@/components/studio-info";
import { Contours, Wave } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";
import { getCatalog, siteImage } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Shop, Services & Booking | Lovely Fobie Glam & Health Consult, Ho",
  description:
    "Shop hair and skincare products, see every treatment and price, and book natural hair care, makeup and PharmD-led skincare at Dave Junction, Ho.",
};

/**
 * The main homepage, at /home. Visitors first land on the showcase at "/"
 * (src/app/(site)/page.tsx), which links here. Section order follows the
 * reference homepage (rea-notes.md §2).
 */
export default async function HomePage() {
  const { products, treatments } = await getCatalog();
  const story = await siteImage("home-story");
  return (
    <>
      <Hero />
      <BestSellersBand products={products} />
      <ShopProducts products={products} />
      <VideoFeature />
      <EbooksSection />
      <ServicesShowcase treatments={treatments} />
      <BookingPaths />
      <StudioGallery />
      <ReviewsBand />

      {/* Plum band with white cards: hours + policy (reference "training" block) */}
      <section id="policy" className="scroll-mt-20 bg-white">
        <div className="bg-mist">
          <Wave className="-mb-px h-16 text-forest sm:h-24" />
        </div>
        <div className="bg-forest px-6 pb-12 pt-6 lg:px-10">
          <Reveal>
            <h2 className="section-title text-center text-white">Studio Policies &amp; Hours</h2>
          </Reveal>
          <div className="mt-10">
            <StudioInfoCards />
          </div>
        </div>
        <Wave flip className="-mt-px h-16 text-forest sm:h-24" />
      </section>

      {/* Reference "behind the chair" block */}
      <section className="overflow-hidden bg-white px-6 pb-6 lg:px-10">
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
    </>
  );
}
