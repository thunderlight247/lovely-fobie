import { ADD_ON_BADGE, ADD_ON_HELP, FIRST_VISIT_BADGE, FIRST_VISIT_HELP, isAddOn, isFirstVisitFree } from "@/lib/add-ons";

const BASE = "inline-flex items-center whitespace-nowrap rounded-[3px] px-1.5 text-[11px] font-bold uppercase leading-5 tracking-wide";

/**
 * Small badges for add-on services ("Add-on", "Free first visit"). The same
 * look everywhere: on the gold-tinted price list, beside names in the booking
 * steps, and over a card photo (`overlay`).
 */
export function ServiceBadges({ slug, overlay = false, className = "" }: { slug: string; overlay?: boolean; className?: string }) {
  const addOn = isAddOn(slug);
  const free = isFirstVisitFree(slug);
  if (!addOn && !free) return null;
  return (
    <span className={`inline-flex flex-wrap gap-1.5 ${className}`}>
      {addOn && (
        <span title={ADD_ON_HELP} className={`${BASE} ${overlay ? "bg-white/95 text-forest-deep shadow-sm" : "bg-gold/25 text-gold-ink"}`}>
          {ADD_ON_BADGE}
        </span>
      )}
      {free && (
        <span title={FIRST_VISIT_HELP} className={`${BASE} ${overlay ? "bg-gold text-gold-ink shadow-sm" : "bg-forest text-white"}`}>
          {FIRST_VISIT_BADGE}
        </span>
      )}
    </span>
  );
}

/** One line under an add-on's name: what it means for booking. */
export function AddOnNote({ slug, className = "" }: { slug: string; className?: string }) {
  if (!isAddOn(slug)) return null;
  return (
    <p className={`text-[13px] leading-snug text-ink/70 ${className}`}>
      {ADD_ON_HELP}
      {isFirstVisitFree(slug) && ` ${FIRST_VISIT_HELP}`}
    </p>
  );
}
