import Link from "next/link";
import { activePromo, promoDate, upcomingPromo } from "@/lib/promo";

/**
 * Promotion strip above the header. Shows by itself from the promo's
 * teaserFrom date, switches to "today only" on the day, and disappears after
 * (dates in src/lib/promo.ts). Rendered per request, so it follows the
 * server's clock like the checkout does.
 */
export function PromoBanner() {
  const today = activePromo();
  const soon = today ? null : upcomingPromo();
  const promo = today ?? soon;
  if (!promo) return null;
  const delivery = promo.productDeliveryFrom ? ` Products ship from ${promoDate(promo.productDeliveryFrom, true)}.` : "";
  return (
    <div role="region" aria-label={promo.name} className="bg-gold px-4 py-2 text-center text-[14px] leading-snug text-gold-ink sm:text-[15px]">
      <p>
        {today ? (
          <>
            <strong>🎂 {promo.name}, today only:</strong> {promo.servicePercent}% off every service you book today, whatever your
            appointment date, and {promo.productPercent}% off all products.{delivery}
          </>
        ) : (
          <>
            <strong>🎂 {promo.name} on {promoDate(promo.day)}:</strong> book that day for {promo.servicePercent}% off any service, whatever your appointment
            date, and {promo.productPercent}% off all products.
          </>
        )}{" "}
        <Link href={today ? "/book" : "/how-to-book"} className="whitespace-nowrap font-bold underline underline-offset-2 hover:text-forest">
          {today ? "Book now" : "How booking works"}
        </Link>
        {today && (
          <>
            {" · "}
            <Link href="/products" className="whitespace-nowrap font-bold underline underline-offset-2 hover:text-forest">
              Shop
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
