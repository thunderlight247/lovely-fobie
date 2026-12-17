import Link from "next/link";
import Image from "@/components/ui/image";
import { ServiceBadges } from "@/components/ui/service-badges";
import {
  HAIR_GUIDE,
  HAIR_GUIDE_INTRO,
  HAIR_GUIDE_NOTE,
  HAIR_GUIDE_NOTE_TITLE,
  HAIR_GUIDE_TITLE,
  SKIN_NOTE,
  SKIN_NOTE_TITLE,
  productAnchor,
  type RecommendedProduct,
} from "@/lib/care-guide";
import { formatGhs } from "@/lib/products";

interface GuideService {
  slug: string;
  name: string;
}

const chipClass =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-forest/35 bg-white px-3.5 py-1.5 text-left text-[14px] font-semibold text-forest transition-colors hover:border-forest hover:bg-forest hover:text-white focus-visible:border-forest";

/**
 * "Which treatment is right for me?" for hair care: each need with the
 * treatments the studio recommends. In the booking steps a tap picks the
 * treatment (`onPick`); elsewhere each treatment links to its booking page.
 * Treatments that are hidden or missing are left out.
 */
export function HairTreatmentGuide({
  services,
  onPick,
  className = "",
}: {
  services: readonly GuideService[];
  onPick?: (slug: string) => void;
  className?: string;
}) {
  const rows = HAIR_GUIDE.map((row) => ({
    need: row.need,
    picks: row.slugs.map((slug) => services.find((s) => s.slug === slug)).filter((s): s is GuideService => !!s),
  })).filter((row) => row.picks.length > 0);
  if (rows.length === 0) return null;

  return (
    <div className={`rounded-lg border border-line bg-mist p-4 sm:p-5 ${className}`}>
      <p className="font-sans text-[17px] font-bold text-forest-deep">{HAIR_GUIDE_TITLE}</p>
      <p className="mt-1 text-[14px] leading-snug text-ink/75">{HAIR_GUIDE_INTRO}</p>
      <ol className="mt-4 grid gap-3">
        {rows.map((row, i) => (
          <li key={row.need} className="rounded-md bg-white p-3 shadow-[0_1px_4px_rgb(61_90_77/0.08)]">
            <p className="flex gap-2 text-[15px] font-semibold leading-snug text-ink">
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-forest text-[12px] font-bold text-white">
                {i + 1}
              </span>
              {row.need}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-8">
              {row.picks.map((s, j) => (
                <span key={s.slug} className="inline-flex items-center gap-2">
                  {j > 0 && <span className="text-[13px] font-semibold text-ink/55">or</span>}
                  {onPick ? (
                    <button type="button" onClick={() => onPick(s.slug)} className={chipClass}>
                      {s.name}
                      <ServiceBadges slug={s.slug} />
                    </button>
                  ) : (
                    <Link href={`/book/hair/${s.slug}`} className={chipClass}>
                      {s.name}
                      <ServiceBadges slug={s.slug} />
                    </Link>
                  )}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <CareNote title={HAIR_GUIDE_NOTE_TITLE} text={HAIR_GUIDE_NOTE} className="mt-4" />
    </div>
  );
}

/** A clear, calm notice with an info mark. */
export function CareNote({ title, text, className = "" }: { title: string; text: string; className?: string }) {
  return (
    <div role="note" className={`flex gap-3 rounded-md border-l-4 border-gold bg-gold/15 px-4 py-3 ${className}`}>
      <span aria-hidden className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-gold text-[13px] font-bold text-gold-ink">
        i
      </span>
      <div>
        <p className="text-[14px] font-bold text-gold-ink">{title}</p>
        <p className="mt-0.5 text-[14px] leading-relaxed text-ink/85">{text}</p>
      </div>
    </div>
  );
}

/**
 * For skincare consultations: the optional-recommendation notice and the
 * products our pharmacist often recommends, linked to the shop.
 */
export function SkinProductNote({ products, className = "" }: { products: readonly RecommendedProduct[]; className?: string }) {
  return (
    <div className={className}>
      <CareNote title={SKIN_NOTE_TITLE} text={SKIN_NOTE} />
      {products.length > 0 && (
        <div className="mt-4">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink/60">Products we often recommend</p>
          <ul className="mt-2 grid gap-2.5 sm:grid-cols-3">
            {products.map((p) => (
              <li key={p.slug}>
                <Link
                  href={productAnchor(p.slug)}
                  target="_blank"
                  className="group flex h-full items-center gap-3 rounded-lg border border-line bg-white p-2.5 transition-colors hover:border-forest sm:flex-col sm:items-stretch sm:text-center"
                >
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-md bg-mist sm:aspect-square sm:size-auto sm:w-full">
                    <Image src={p.image} alt={p.name} fill sizes="(min-width:640px) 180px, 64px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold leading-snug text-ink group-hover:text-forest">{p.name}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-ink/70">{p.use}</span>
                    <span className="mt-1 block text-[13px] font-semibold text-forest">
                      {!p.inStock ? "Out of stock" : p.price !== undefined ? formatGhs(p.price) : "Available at the studio"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] leading-snug text-ink/60">Shown for information only. Nothing is added to your booking.</p>
        </div>
      )}
    </div>
  );
}
