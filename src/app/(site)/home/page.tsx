import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { BestSellersBand } from "@/components/home/best-sellers-band";
import { ShopProducts } from "@/components/home/shop-products";
import { EbooksSection } from "@/components/home/ebooks-section";
import { ServicesShowcase } from "@/components/home/services-showcase";
import { BookingPaths } from "@/components/home/booking-paths";
import { StudioInfoCards } from "@/components/studio-info";
import { Wave } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";
import { getCatalog } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Shop, Services & Booking | Lovely Fobie Glam & Health Consult, Ho",
  description:
    "Shop hair and skincare products, see every treatment and price, and book natural hair care, makeup and PharmD-led skincare at Dave Junction, Ho.",
};

/**
 * The main homepage, at /home. Visitors first land on the showcase at "/"
 * (src/app/(site)/page.tsx), which links here. Section order follows the
 * reference homepage (rea-notes.md §2). Reviews, the studio gallery, the
 * client videos and About Us live on the showcase instead, so the two pages
 * share only product and service photos.
 */
export default async function HomePage() {
  const { products, treatments } = await getCatalog();
  return (
    <>
      <Hero />
      <BestSellersBand products={products} />
      <ShopProducts products={products} />
      <EbooksSection />
      <ServicesShowcase treatments={treatments} />
      <BookingPaths />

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

    </>
  );
}
