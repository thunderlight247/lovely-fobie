"use client";

import Image from "@/components/ui/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { telHref, whatsappHref } from "@/lib/site-settings";
import { useSiteSettings } from "@/components/site-settings-provider";
import {
  CalendarIcon,
  CloseIcon,
  InfoIcon,
  MenuIcon,
  PhoneIcon,
  PinIcon,
  TagIcon,
  BagIcon,
  SparkleIcon,
  VideoCallIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";

export interface MenuService {
  href: string;
  label: string;
  image: string;
}

/** The phone tab bar's "Menu" tab toggles the drawer with this event. */
export const OPEN_MENU_EVENT = "lf:open-menu";
export const MENU_STATE_EVENT = "lf:menu-state";

const MORE = [
  { href: "/online-consultation", label: "Online Consultation", hint: "Paid consultation + hair guides", Icon: VideoCallIcon },
  { href: "/products", label: "Products", hint: "Shop and pay online", Icon: BagIcon },
  { href: "/gallery", label: "Our Work", hint: "Photos of finished looks", Icon: SparkleIcon },
  { href: "/pricing", label: "Prices", hint: "Every service and price", Icon: TagIcon },
  { href: "/how-to-book", label: "How To Book", hint: "Steps, deposit and reminders", Icon: InfoIcon },
  { href: "/contact", label: "Contact & Location", hint: "Hours, map and directions", Icon: PinIcon },
] as const;

export function MobileNav({ services }: { services: MenuService[] }) {
  const { contact } = useSiteSettings();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const show = () => setOpen((v) => !v);
    window.addEventListener(OPEN_MENU_EVENT, show);
    return () => window.removeEventListener(OPEN_MENU_EVENT, show);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(MENU_STATE_EVENT, { detail: open }));
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const here = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
        className="lf-btn grid size-11 place-items-center rounded-full"
      >
        <MenuIcon width={24} height={24} />
      </button>

      <div
        className={`fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <nav
        id="mobile-menu"
        aria-label="Menu"
        inert={!open}
        className={`fixed bottom-[calc(62px+env(safe-area-inset-bottom))] left-0 top-0 z-50 flex w-[88%] max-w-[380px] flex-col overflow-hidden rounded-br-2xl bg-white shadow-2xl transition-transform duration-300 ease-[var(--ease-out-slow)] ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between gap-3 bg-forest px-5 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] text-white">
          <span>
            <span className="block font-serif text-[19px] uppercase tracking-[0.14em]">Lovely Fobie</span>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-white/70">Glam &amp; Health Consult</span>
          </span>
          <button ref={closeRef} type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="lf-btn grid size-11 place-items-center rounded-full">
            <CloseIcon width={24} height={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
          <Link href="/book" className="btn-primary w-full py-3.5 text-[16px]">
            <CalendarIcon width={20} height={20} /> Book An Appointment
          </Link>

          <p className="mb-2 mt-6 px-1 text-[12px] font-bold uppercase tracking-[0.12em] text-ink/55">Services</p>
          <ul className="grid grid-cols-2 gap-2.5">
            {services.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={here(s.href) ? "page" : undefined}
                  className={`group relative block aspect-[4/3] overflow-hidden rounded-lg ${here(s.href) ? "ring-[3px] ring-gold" : ""}`}
                >
                  <Image src={s.image} alt="" fill sizes="170px" className="object-cover transition-transform duration-300 group-active:scale-95" />
                  <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/20 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-2.5 text-[14px] font-bold text-white">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="mb-1 mt-6 px-1 text-[12px] font-bold uppercase tracking-[0.12em] text-ink/55">More</p>
          <ul>
            {MORE.map(({ href, label, hint, Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={here(href) ? "page" : undefined}
                  className={`flex min-h-14 items-center gap-3 rounded-lg px-2 ${here(href) ? "bg-tint" : "active:bg-mist"}`}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mist text-forest">
                    <Icon width={20} height={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold text-ink">{label}</span>
                    <span className="block truncate text-[12px] text-ink/60">{hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 border-t border-line bg-mist px-5 pb-4 pt-4 text-[13px] text-ink/75">
          <p className="flex items-start gap-2">
            <PinIcon width={16} height={16} className="mt-0.5 shrink-0 text-forest" /> {contact.address}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <a href={telHref(contact.phoneDisplay)} className="lf-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-forest bg-white font-bold text-forest">
              <PhoneIcon width={18} height={18} /> Call
            </a>
            <a
              href={whatsappHref(contact, "Hello Lovely Fobie, I have a question.")}
              target="_blank"
              rel="noopener noreferrer"
              className="lf-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-forest font-bold text-white"
            >
              <WhatsAppIcon width={18} height={18} /> WhatsApp
            </a>
          </div>
        </div>
      </nav>
    </>
  );
}
