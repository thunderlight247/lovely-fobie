"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DEFAULT_BOOKING_TEXT, whatsappHref } from "@/lib/site-settings";
import { useSiteSettings } from "@/components/site-settings-provider";
import { CloseIcon, MenuIcon, WhatsAppIcon } from "@/components/ui/icons";
import { NAV_LINKS } from "./nav-links";

export function MobileNav() {
  const { contact } = useSiteSettings();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
        className="p-2"
      >
        <MenuIcon width={24} height={24} />
      </button>

      <div
        className={`fixed inset-0 z-50 bg-ink/40 transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <nav
        id="mobile-menu"
        aria-label="Mobile"
        inert={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-sm flex-col bg-white transition-transform duration-300 ease-[var(--ease-out-slow)] ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between bg-forest px-5 py-4 text-white">
          <span className="font-serif text-lg uppercase tracking-[0.14em]">Menu</span>
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="p-1">
            <CloseIcon width={24} height={24} />
          </button>
        </div>
        <ul className="flex-1 overflow-y-auto">
          {NAV_LINKS.map((l) => (
            <li key={l.href} className="border-b border-line">
              <Link href={l.href} className="block px-5 py-4 text-sm font-bold uppercase tracking-[0.08em]">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="space-y-3 bg-mist p-5 text-sm">
          <p>{contact.address}</p>
          <a href={whatsappHref(contact, DEFAULT_BOOKING_TEXT)} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
            <WhatsAppIcon /> Chat With Front Desk
          </a>
        </div>
      </nav>
    </>
  );
}
