import Image from "@/components/ui/image";
import Link from "next/link";
import { BUSINESS } from "@/lib/site";
import { DEFAULT_BOOKING_TEXT, telHref, whatsappHref } from "@/lib/site-settings";
import { CalendarIcon, PhoneIcon, SearchIcon, UserIcon, WhatsAppIcon } from "@/components/ui/icons";
import { MobileNav } from "./mobile-nav";
import { NAV_LINKS } from "./nav-links";
import { getCatalog, siteImage } from "@/lib/server/catalog";
import { MAIN_HOME_PATH } from "@/lib/paths";


/** Emblem + spaced serif wordmark, laid out like the reference logo lock-up. */
export async function Logo({ light = false, size = "lg" }: { light?: boolean; size?: "sm" | "lg" }) {
  const lg = size === "lg";
  const mark = await siteImage("logo");
  return (
    <Link href={MAIN_HOME_PATH} className="inline-flex items-center gap-3" aria-label={`${BUSINESS.shortName}, home`}>
      <Image
        src={mark.src}
        alt=""
        width={lg ? 52 : 32}
        height={lg ? 52 : 32}
        priority
        className="aspect-square rounded-full object-cover"
      />
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif uppercase tracking-[0.12em] ${lg ? "text-[31px]" : "text-[17px]"} ${light ? "text-white" : "text-forest"}`}
        >
          Lovely Fobie
        </span>
        <span
          className={`mt-1 font-sans font-semibold uppercase tracking-[0.3em] ${lg ? "text-[10px]" : "text-[7px]"} ${light ? "text-white/80" : "text-ink"}`}
        >
          Glam &amp; Health Consult
        </span>
      </span>
    </Link>
  );
}

function SearchForm({ className = "" }: { className?: string }) {
  return (
    <form action="/services" role="search" className={`flex items-center border-b border-ink ${className}`}>
      <label htmlFor="site-search" className="sr-only">
        Search treatments
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        placeholder="Search"
        className="w-full bg-transparent py-1 text-[18px] text-ink placeholder:text-ink/80 focus:outline-none"
      />
      <button type="submit" aria-label="Search" className="p-1 text-ink hover:text-forest">
        <SearchIcon width={26} height={26} />
      </button>
    </form>
  );
}

export async function Header() {
  const catalog = await getCatalog();
  const { contact } = catalog.settings;
  const menuServices = NAV_LINKS.filter((l) => l.href.startsWith("/services/")).map((l) => ({
    href: l.href,
    label: l.label,
    image: catalog.pillars.find((p) => `/services/${p.id}` === l.href)?.images[1] ?? "/images/lf/logo-mark.png",
  }));
  const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`;
  const iconLink = "relative p-1 text-ink transition-colors hover:text-forest";
  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_var(--color-line)] lg:static lg:shadow-none">
      {/* Desktop: Visit Us · logo · search + icons */}
      <div className="mx-auto hidden h-[108px] max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center gap-8 px-10 lg:grid">
        <div className="flex items-center gap-6">
          <p className="max-w-[330px] text-[18px] leading-[24px]">
            <em className="font-bold text-forest">Visit Us: </em>
            <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-forest">
              {contact.address}
            </a>
          </p>
        </div>
        <Logo />
        <div className="flex items-center justify-end gap-5">
          <SearchForm className="w-[170px]" />
          <a href={telHref(contact.phoneDisplay)} aria-label={`Call ${contact.phoneDisplay}`} className={iconLink}>
            <PhoneIcon width={28} height={28} />
          </a>
          <a href={whatsappHref(contact, DEFAULT_BOOKING_TEXT)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp the front desk" className={iconLink}>
            <WhatsAppIcon width={27} height={27} />
          </a>
          <Link href="/book" aria-label="Book an appointment" className={iconLink}>
            <CalendarIcon width={28} height={28} />
            <span className="absolute -right-1.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-forest px-1 text-[10px] font-bold text-white">
              3
            </span>
            <span className="sr-only">(3 booking slots daily)</span>
          </Link>
        </div>
      </div>

      <nav aria-label="Main" className="relative hidden bg-mist lg:block">
        <ul className="mx-auto flex h-[50px] max-w-[1600px] items-center justify-center gap-4 px-6 xl:gap-6 xl:px-10">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="whitespace-nowrap text-[13px] font-bold uppercase tracking-[0.03em] text-ink transition-colors hover:text-forest xl:text-[15px] xl:tracking-[0.04em]"
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/contact"
              className="flex items-center gap-1.5 whitespace-nowrap border-l border-line pl-4 text-[13px] text-ink hover:text-forest xl:pl-6 xl:text-[15px]"
            >
              <UserIcon width={16} height={16} className="text-forest" /> Contact Us
            </Link>
          </li>
        </ul>
      </nav>

      {/* Mobile: hamburger · search · logo · phone · book */}
      <div className="grid grid-cols-[44px_1fr_44px] items-center gap-2 px-3 py-2 lg:hidden">
        <MobileNav services={menuServices} />
        <div className="flex justify-center">
          <Logo size="sm" />
        </div>
        <a
          href={telHref(contact.phoneDisplay)}
          aria-label={`Call ${contact.phoneDisplay}`}
          className="lf-btn grid size-11 place-items-center rounded-full text-forest"
        >
          <PhoneIcon width={22} height={22} />
        </a>
      </div>
    </header>
  );
}
