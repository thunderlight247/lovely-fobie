import type { BookingCategory, BookingService } from "@/components/booking/booking-wizard";
import { getCatalog } from "./catalog";

/** What the booking steps need: categories and services with live prices and deposits. */
export async function bookingData(): Promise<{ categories: BookingCategory[]; services: BookingService[] }> {
  const { pillars, treatments } = await getCatalog();
  return {
    // Only areas with something bookable (e.g. Training before courses are added is left out).
    categories: pillars
      .filter((p) => treatments.some((t) => t.category === p.id))
      .map((p) => ({ id: p.id, title: p.title, subtitle: p.subtitle, image: p.images[1] })),
    services: treatments.map((t) => ({
      slug: t.slug,
      name: t.name,
      category: t.category,
      shortNote: t.shortNote,
      priceGuide: t.priceGuide,
      duration: t.duration,
      depositAmount: t.depositAmount,
      basePrice: t.basePrice,
      image: t.image,
    })),
  };
}
