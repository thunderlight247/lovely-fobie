import type { BookingCategory, BookingService } from "@/components/booking/booking-wizard";
import { styleOptions, type StyleOption } from "@/lib/styling";
import { activePromo, type Promo } from "@/lib/promo";
import { skinProductPicks, type RecommendedProduct } from "@/lib/care-guide";
import { getCatalog } from "./catalog";

/** What the booking steps need: categories and services with live prices and deposits. */
export async function bookingData(): Promise<{ categories: BookingCategory[]; services: BookingService[]; styles: StyleOption[]; promo: Promo | null; skinProducts: RecommendedProduct[] }> {
  const { pillars, treatments, priceGroups, products } = await getCatalog();
  return {
    // Products the pharmacist may recommend, shown with skincare consultations.
    skinProducts: skinProductPicks(products),
    // Decided on the server per request; the checkout charges by the same rule.
    promo: activePromo(),
    styles: styleOptions(priceGroups),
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
