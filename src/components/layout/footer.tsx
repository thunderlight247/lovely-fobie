import Link from "next/link";
import { BUSINESS, HOURS, PILLARS, WHATSAPP_URL } from "@/lib/site";
import { Wave } from "@/components/ui/decor";
import { ClockIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/ui/icons";
import { Wordmark } from "./header";

const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.address)}`;

export function Footer() {
  const openDays = HOURS.filter((h) => !h.closed).map((h) => h.day.slice(0, 3));
  const closedDays = HOURS.filter((h) => h.closed).map((h) => h.day);

  return (
    <footer className="text-white">
      <Wave className="-mb-px text-plum" />
      <div className="bg-plum">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
          <div className="space-y-4">
            <Wordmark light />
            <p className="text-[15px] leading-relaxed text-white/80">In partnership with {BUSINESS.partner}.</p>
          </div>

          <div>
            <h2 className="font-serif text-xl uppercase tracking-[0.08em]">Visit</h2>
            <ul className="mt-5 space-y-4 text-[15px]">
              <li className="flex gap-3">
                <PinIcon className="mt-0.5 shrink-0" />
                <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-gold">
                  {BUSINESS.address}
                </a>
              </li>
              <li className="flex gap-3">
                <PhoneIcon className="mt-0.5 shrink-0" />
                <a href={`tel:${BUSINESS.phoneTel}`} className="underline underline-offset-4 hover:text-gold">
                  {BUSINESS.phoneDisplay}
                </a>
              </li>
              <li className="flex gap-3">
                <WhatsAppIcon className="mt-0.5 shrink-0" />
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-gold">
                  Chat with the front desk
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-serif text-xl uppercase tracking-[0.08em]">Helpful Links</h2>
            <ul className="mt-5 space-y-3 text-[15px] text-white/85">
              <li><Link href="/services" className="hover:text-gold">All Services</Link></li>
              {PILLARS.map((p) => (
                <li key={p.id}>
                  <Link href={`/services/${p.id}`} className="hover:text-gold">{p.title}</Link>
                </li>
              ))}
              <li><Link href="/#policy" className="hover:text-gold">Salon Policy</Link></li>
              <li><Link href="/contact" className="hover:text-gold">Book &amp; Contact</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="font-serif text-xl uppercase tracking-[0.08em]">Hours</h2>
            <p className="mt-5 flex gap-3 text-[15px] leading-relaxed">
              <ClockIcon className="mt-0.5 shrink-0" />
              <span>
                {openDays.join(", ")}
                <br />
                9:00 AM – 8:00 PM
                <br />
                <span className="text-white/70">Closed {closedDays.join(" & ")}</span>
              </span>
            </p>
            <p className="mt-4 text-sm text-white/70">{BUSINESS.payment}</p>
          </div>
        </div>
      </div>
      <div className="bg-plum-deep px-6 py-4 text-center text-[13px] text-white/75">
        © {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.
      </div>
    </footer>
  );
}
