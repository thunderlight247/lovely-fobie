"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BagIcon, CalendarIcon, HomeIcon, MenuIcon, SparkleIcon } from "@/components/ui/icons";
import { MENU_STATE_EVENT, OPEN_MENU_EVENT } from "./mobile-nav";
import { MAIN_HOME_PATH, SHOWCASE_PATH } from "@/lib/paths";

const TABS = [
  { href: MAIN_HOME_PATH, label: "Home", Icon: HomeIcon, match: (p: string) => p === MAIN_HOME_PATH || p === SHOWCASE_PATH },
  { href: "/services", label: "Services", Icon: SparkleIcon, match: (p: string) => p.startsWith("/services") },
  { href: "/book", label: "Book", Icon: CalendarIcon, match: (p: string) => p.startsWith("/book") },
  { href: "/products", label: "Shop", Icon: BagIcon, match: (p: string) => p.startsWith("/products") },
] as const;

/** Phone tab bar for the website, with a raised pill that springs to the current tab. */
export function TabBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onState = (e: Event) => setMenuOpen(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(MENU_STATE_EVENT, onState);
    return () => window.removeEventListener(MENU_STATE_EVENT, onState);
  }, []);

  const found = TABS.findIndex((t) => t.match(pathname));
  const index = menuOpen ? 4 : found < 0 ? 4 : found;

  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgb(15_59_39/0.08)] backdrop-blur lg:hidden"
    >
      <span aria-hidden className="lf-tab-pill pointer-events-none absolute inset-y-0 left-0 w-1/5" style={{ transform: `translateX(${index * 100}%)` }}>
        <span
          key={index}
          className="absolute left-1/2 top-1 h-[56px] w-[64px] rounded-2xl bg-forest shadow-[0_10px_20px_rgb(14_85_54/0.35)] ring-4 ring-white"
          style={{ transform: "translate(-50%, -10px)" }}
        />
      </span>
      {TABS.map(({ href, label, Icon }, i) => (
        <Link
          key={href}
          href={href}
          aria-current={found === i ? "page" : undefined}
          className="lf-tab-item relative z-10 flex min-h-[62px] flex-col items-center justify-center text-[11px] font-bold"
        >
          <span className={`lf-tab-lift flex flex-col items-center gap-0.5 ${index === i ? "-translate-y-2.5 text-white" : "text-ink/65"}`}>
            <Icon width={22} height={22} strokeWidth={1.8} />
            {label}
          </span>
        </Link>
      ))}
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))}
        aria-expanded={menuOpen}
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-controls="mobile-menu"
        className="lf-tab-item relative z-10 flex min-h-[62px] flex-col items-center justify-center text-[11px] font-bold"
      >
        <span className={`lf-tab-lift flex flex-col items-center gap-0.5 ${index === 4 ? "-translate-y-2.5 text-white" : "text-ink/65"}`}>
          <MenuIcon width={22} height={22} strokeWidth={1.8} />
          Menu
        </span>
      </button>
    </nav>
  );
}
