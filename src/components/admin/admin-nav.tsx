"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

type IconName = "home" | "calendar" | "cash" | "tag" | "photo" | "book" | "team" | "user" | "people" | "page" | "clock" | "star" | "video";

const ICONS: Record<IconName, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  tag: (
    <>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10 5-3v10l-5-3z" />
    </>
  ),
  photo: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="9.5" r="1.8" />
      <path d="m21 16-5-5-8 8" />
    </>
  ),
  book: (
    <>
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
      <path d="M4 21V5M8 7h7" />
    </>
  ),
  people: (
    <>
      <circle cx="8" cy="9" r="3" />
      <circle cx="16.5" cy="9.5" r="2.5" />
      <path d="M2.5 19c.5-3 2.7-4.6 5.5-4.6s5 1.6 5.5 4.6M14 14.6c3 0 5 1.4 5.6 4.4" />
    </>
  ),
  page: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  cash: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  team: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c2 .6 3.2 2.3 3.5 5.2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5" />
    </>
  ),
};

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Shown as a count bubble, e.g. new booking requests */
  count?: number;
  /** Leave out of the phone tab bar (still in the side menu) */
  desktopOnly?: boolean;
}

function NavIcon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[22px]" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

function Count({ n }: { n?: number }) {
  if (!n) return null;
  return (
    <span className="ml-auto min-w-5 rounded-full bg-gold px-1.5 text-center text-[11px] font-bold leading-5 text-gold-ink">
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function SideNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] font-semibold transition-colors ${
              active ? "bg-forest text-white" : "text-ink hover:bg-tint"
            }`}
          >
            <NavIcon name={item.icon} />
            {item.label}
            <Count n={item.count} />
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ items: all }: { items: NavItem[] }) {
  const pathname = usePathname();
  const items = all.filter((i) => !i.desktopOnly);
  return (
    <nav
      aria-label="Dashboard"
      className="fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              active ? "text-forest" : "text-ink/60"
            }`}
          >
            {active && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b bg-forest" />}
            <NavIcon name={item.icon} />
            {item.label}
            {!!item.count && (
              <span className="absolute left-[calc(50%+6px)] top-2 min-w-[18px] rounded-full bg-gold px-1 text-center text-[10px] leading-[18px] text-gold-ink">
                {item.count > 99 ? "99+" : item.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Phone navigation: top bar + bottom bar with a Menu that lists every */
/* section of the Studio Desk.                                         */
/* ------------------------------------------------------------------ */

const PRIMARY = ["/admin", "/admin/bookings", "/admin/clients", "/admin/payments"];

const GROUPS: { title: string; hrefs: string[] }[] = [
  { title: "Daily work", hrefs: ["/admin", "/admin/bookings", "/admin/waitlist", "/admin/clients", "/admin/payments", "/admin/guides"] },
  { title: "Shop & website", hrefs: ["/admin/catalog", "/admin/images", "/admin/gallery", "/admin/videos", "/admin/reviews", "/admin/content"] },
  { title: "Admin", hrefs: ["/admin/activity", "/admin/team", "/admin/account"] },
];

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-[22px]" aria-hidden>
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

export function MobileNav({
  items,
  staffName,
  roleLabel,
  logo,
  signOutAction,
}: {
  items: NavItem[];
  staffName: string;
  roleLabel: string;
  logo: ReactNode;
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const current = [...items].sort((a, b) => b.href.length - a.href.length).find((i) => isActive(pathname, i.href));
  const primary = PRIMARY.map((h) => items.find((i) => i.href === h)).filter(Boolean) as NavItem[];
  const primaryIndex = primary.findIndex((i) => current?.href === i.href);
  const tabIndex = open || primaryIndex < 0 ? 4 : primaryIndex;
  const moreCount = items.filter((i) => !PRIMARY.includes(i.href)).reduce((n, i) => n + (i.count ?? 0), 0);

  // Close on navigation and on Escape; lock page scroll while open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-forest px-4 py-2.5 text-white lg:hidden">
        {logo}
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-white/70">Studio Desk</span>
          <span className="block truncate text-[16px] font-bold">{current?.label ?? "Studio Desk"}</span>
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="relative grid size-11 place-items-center rounded-full hover:bg-white/10"
        >
          <MenuIcon open={false} />
          {moreCount > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-gold" />}
        </button>
      </header>

      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(15_59_39/0.06)] lg:hidden"
      >
        {/* The raised pill: slides with a spring to the chosen tab */}
        <span
          aria-hidden
          className="lf-tab-pill pointer-events-none absolute inset-y-0 left-0 w-1/5"
          style={{ transform: `translateX(${tabIndex * 100}%)` }}
        >
          <span
            key={tabIndex}
            className="absolute left-1/2 top-1 h-[58px] w-[68px] rounded-2xl bg-forest shadow-[0_10px_20px_rgb(14_85_54/0.35)] ring-4 ring-white"
            style={{ transform: "translate(-50%, -10px)" }}
          />
        </span>
        {primary.map((item, i) => {
          const active = i === tabIndex;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className="lf-tab-item relative z-10 flex min-h-16 flex-col items-center justify-center text-[11px] font-bold"
            >
              <span className={`lf-tab-lift relative flex flex-col items-center gap-0.5 ${active ? "-translate-y-2.5 text-white" : "text-ink/60"}`}>
                <NavIcon name={item.icon} />
                {item.label}
                {!!item.count && (
                  <span className="absolute -right-3 -top-1.5 min-w-[18px] rounded-full bg-gold px-1 text-center text-[10px] leading-[18px] text-gold-ink">
                    {item.count > 99 ? "99+" : item.count}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="lf-tab-item relative z-10 flex min-h-16 flex-col items-center justify-center text-[11px] font-bold"
        >
          <span className={`lf-tab-lift relative flex flex-col items-center gap-0.5 ${tabIndex === 4 ? "-translate-y-2.5 text-white" : "text-ink/60"}`}>
            <MenuIcon open={false} />
            Menu
            {moreCount > 0 && (
              <span className="absolute -right-3 -top-1.5 min-w-[18px] rounded-full bg-gold px-1 text-center text-[10px] leading-[18px] text-gold-ink">
                {moreCount}
              </span>
            )}
          </span>
        </button>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Studio Desk menu">
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-forest-deep/50" />
          <div
            ref={panelRef}
            className="absolute inset-y-0 right-0 flex w-[86%] max-w-[360px] flex-col bg-white shadow-2xl"
            style={{ animation: "booking-step-in .2s ease-out" }}
          >
            <div className="flex items-center gap-3 border-b border-line px-5 py-4">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{staffName}</span>
                <span className="block text-[13px] text-ink/65">{roleLabel}</span>
              </span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-11 place-items-center rounded-full hover:bg-mist">
                <MenuIcon open />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-3">
              {GROUPS.map((g) => {
                const list = g.hrefs.map((h) => items.find((i) => i.href === h)).filter(Boolean) as NavItem[];
                if (!list.length) return null;
                return (
                  <div key={g.title} className="mb-3">
                    <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.1em] text-ink/50">{g.title}</p>
                    {list.map((item) => {
                      const active = isActive(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={`flex min-h-12 items-center gap-3 rounded-md px-3 text-[16px] font-semibold ${
                            active ? "bg-forest text-white" : "text-ink hover:bg-tint"
                          }`}
                        >
                          <NavIcon name={item.icon} />
                          {item.label}
                          <Count n={item.count} />
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <a href="/" className="text-[14px] font-bold text-forest hover:underline">
                View website
              </a>
              <form action={signOutAction}>
                <button className="min-h-11 rounded-md border border-line px-4 text-[14px] font-bold hover:border-forest hover:text-forest">Sign out</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
