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

/** Section order follows the reference homepage (rea-notes.md §2). */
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
            <p className="eyebrow">Meet Lovely Fobie</p>
            <h2 className="section-title mt-2">Beauty That Starts With Health</h2>
            <p className="mx-auto mt-5 max-w-[560px] text-[17px] leading-[26px]">
              Lovely Fobie began with one belief: <strong>your hair and skin deserve informed care.</strong>
            </p>
            <p className="mx-auto mt-3 max-w-[560px] text-[17px] leading-[26px]">
              Every skin service is guided by a Doctor of Pharmacy, and every hair and glam session starts by listening
              to what you need, now in partnership with {BUSINESS.partner}.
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
