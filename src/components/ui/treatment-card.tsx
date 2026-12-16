import Image from "@/components/ui/image";
import Link from "next/link";
import type { Treatment } from "@/lib/site";
import { ServiceBadges } from "@/components/ui/service-badges";
import { isAddOn } from "@/lib/add-ons";

/** White card, image over a mint band, gold "Book" bar (rea-notes §5 product card). */
export function TreatmentCard({ treatment }: { treatment: Treatment }) {
  const href = `/services/${treatment.category}/${treatment.slug}`;
  return (
    <article className="group flex h-full flex-col bg-white p-3 shadow-[0_4px_18px_rgb(61_90_77/0.10)]">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-mist">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[38%] bg-mint/70" />
        <Image
          src={treatment.image}
          alt={treatment.name}
          fill
          sizes="(min-width:1024px) 25vw, (min-width:640px) 45vw, 80vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {treatment.duration && (
          <span className="absolute left-2 top-2 rounded-[4px] bg-white/95 px-2 text-xs uppercase leading-5 tracking-wide text-ink">
            {treatment.duration}
          </span>
        )}
        <ServiceBadges slug={treatment.slug} overlay className="absolute right-2 top-2 justify-end" />
      </Link>
      <Link
        href={`/book/${treatment.category}/${treatment.slug}`}
        className="block bg-gold py-2.5 text-center text-sm font-semibold text-gold-ink transition-colors hover:bg-forest hover:text-white lg:-mt-11 lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:focus:translate-y-0 lg:focus:opacity-100 lg:relative lg:transition-all"
      >
        {isAddOn(treatment.slug) ? "Add To A Booking" : "Book This Treatment"}
      </Link>
      <div className="flex flex-1 flex-col items-center px-2 pb-3 pt-4 text-center">
        <h3 className="font-sans text-lg leading-[22px] tracking-[0.02em]">
          <Link href={href} className="transition-colors hover:text-ink-soft">
            {treatment.name}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/75">{treatment.shortNote}</p>
        <p className="mt-auto pt-3 text-sm font-semibold text-forest">{treatment.priceGuide}</p>
      </div>
    </article>
  );
}
