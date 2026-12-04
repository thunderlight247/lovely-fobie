import Link from "next/link";
import { BUSINESS } from "@/lib/site";
import { PhoneIcon } from "@/components/ui/icons";
import { MobileNav } from "./mobile-nav";
import { NAV_LINKS } from "./nav-links";

const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.address)}`;

export function Wordmark({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex flex-col items-center leading-none" aria-label={`${BUSINESS.shortName}, home`}>
      <span
        className={`font-serif uppercase tracking-[0.14em] ${compact ? "text-lg" : "text-[28px]"} ${light ? "text-white" : "text-plum"}`}
      >
        Lovely Fobie
      </span>
      <span
        className={`mt-1 font-sans font-semibold uppercase tracking-[0.32em] ${compact ? "text-[8px]" : "text-[10px]"} ${light ? "text-white/80" : "text-ink"}`}
      >
        Glam &amp; Health Consult
      </span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_var(--color-line)] lg:static lg:shadow-none">
      {/* Desktop: address · wordmark · actions */}
      <div className="mx-auto hidden max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center gap-8 px-10 py-6 lg:grid">
        <p className="text-[15px] leading-snug">
          <em className="font-bold">Visit Us: </em>
          <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-plum">
            {BUSINESS.address}
          </a>
        </p>
        <Wordmark />
        <div className="flex items-center justify-end gap-6">
          <a href={`tel:${BUSINESS.phoneTel}`} className="flex items-center gap-2 text-[15px] transition-colors hover:text-plum">
            <PhoneIcon /> {BUSINESS.phoneDisplay}
          </a>
          <Link href="/contact" className="btn-primary px-6 py-2.5 text-sm">
            Book Now
          </Link>
        </div>
      </div>

      <nav aria-label="Main" className="hidden bg-mist lg:block">
        <ul className="mx-auto flex max-w-[1600px] items-center justify-center gap-10 px-10">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="block py-4 text-sm font-bold uppercase tracking-[0.08em] text-ink transition-colors hover:text-plum"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Mobile: compact sticky bar */}
      <div className="flex items-center justify-between px-4 py-3 lg:hidden">
        <MobileNav />
        <Wordmark compact />
        <a href={`tel:${BUSINESS.phoneTel}`} aria-label={`Call ${BUSINESS.phoneDisplay}`} className="p-2">
          <PhoneIcon width={22} height={22} />
        </a>
      </div>
    </header>
  );
}
