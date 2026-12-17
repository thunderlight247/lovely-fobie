import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { BestSellersBand } from "@/components/home/best-sellers-band";
import { ShopProducts } from "@/components/home/shop-products";
import { EbooksSection } from "@/components/home/ebooks-section";
import { ServicesShowcase } from "@/components/home/services-showcase";
import { BookingPaths } from "@/components/home/booking-paths";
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
 * client videos, About Us and hours & policy live on the showcase instead, so the two pages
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
    </>
  );
}
