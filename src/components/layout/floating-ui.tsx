"use client";

import type React from "react";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DEFAULT_BOOKING_TEXT, whatsappHref } from "@/lib/site-settings";
import { useSiteSettings } from "@/components/site-settings-provider";
import { CloseIcon, WhatsAppIcon } from "@/components/ui/icons";

const KEY = "lf_dismissed_overlays";

function useDismissed(id: string) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const list: string[] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    setHidden(list.includes(id));
  }, [id]);
  const dismiss = () => {
    const list: string[] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    sessionStorage.setItem(KEY, JSON.stringify([...new Set([...list, id])]));
    setHidden(true);
  };
  return [hidden, dismiss] as const;
}

/**
 * Persistent overlays from the reference: a vertical gold tab on the right
 * edge, a forest promo pill bottom-left and a dark chat pill bottom-right.
 */
export function FloatingUI() {
  const { contact } = useSiteSettings();
  const [tabHidden, hideTab] = useDismissed("side-tab");
  const [pillHidden, hidePill] = useDismissed("promo-pill");

  return (
    <>
      {!tabHidden && (
        <div style={{ "--d": "1.1s" } as React.CSSProperties} className="intro intro-edge fixed right-0 top-1/2 z-30 hidden -translate-y-1/2 sm:block">
          <Link
            href="/book"
            className="flex h-[284px] w-[50px] items-center justify-center rounded-l-[6px] bg-gold font-serif text-[19px] font-medium text-gold-ink shadow-[-3px_3px_10px_rgb(0_0_0/0.18)] transition-colors hover:bg-forest hover:text-white [writing-mode:vertical-rl]"
          >
            Book An Appointment
          </Link>
          <button
            type="button"
            aria-label="Hide booking tab"
            onClick={hideTab}
            className="absolute -bottom-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white ring-2 ring-white"
          >
            <CloseIcon width={12} height={12} strokeWidth={2.4} />
          </button>
        </div>
      )}

      {!pillHidden && (
        <div style={{ "--d": "1.3s" } as React.CSSProperties} className="intro fixed bottom-5 left-5 z-30 hidden items-center rounded-[4px] bg-forest text-white shadow-lg lg:flex">
          <Link href="/products" className="py-3 pl-[18px] pr-2 text-[16px] font-medium sm:text-[17px]">
            Shop Our Products
          </Link>
          <button type="button" aria-label="Hide shop prompt" onClick={hidePill} className="py-3 pl-2 pr-4">
            <CloseIcon width={16} height={16} strokeWidth={2.4} />
          </button>
        </div>
      )}

      <a
        href={whatsappHref(contact, DEFAULT_BOOKING_TEXT)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        style={{ "--d": "1.4s" } as React.CSSProperties}
        className="intro fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-4 z-30 inline-flex items-center gap-2 rounded-full bg-[#23352c] px-4 py-3 text-[15px] text-white shadow-lg transition-colors hover:bg-forest lg:bottom-5 lg:right-5 lg:rounded-[18px] lg:px-[18px] lg:text-[16px]"
      >
        <WhatsAppIcon width={18} height={18} />
        <span>Chat</span>
      </a>
    </>
  );
}
