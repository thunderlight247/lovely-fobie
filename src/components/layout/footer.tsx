import Link from "next/link";
import { BUSINESS, GOOGLE_REVIEW_URL, PILLARS, WHATSAPP_URL } from "@/lib/site";
import { PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/ui/icons";
import { Wave } from "@/components/ui/decor";
import { Logo } from "./header";
import { TipsSignup } from "./tips-signup";

const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.address)}`;

const heading = "font-serif text-[20px] uppercase tracking-[0.1em]";

export function Footer() {
  return (
    <footer className="text-white">
      <Wave shape="soft" className="-mb-px h-14 bg-white text-forest sm:h-24" />
      <div className="bg-forest">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 pb-12 pt-16 lg:grid-cols-[1.3fr_1fr_1fr] lg:px-10">
        <div className="text-center lg:text-left">
          <h2 className={heading}>Beauty Tips On WhatsApp</h2>
          <p className="mx-auto mt-4 max-w-md text-[17px] leading-relaxed text-white/90 lg:mx-0">
            Ready for healthier hair and skin? Leave your name and we&apos;ll open a chat so the front desk can share
            care tips and open slots with you.
          </p>
          <p className="mt-3 text-[17px] text-white/90">
            <em>No spam</em>, just the good stuff your hair and skin will thank you for.
          </p>
          <TipsSignup />
        </div>

        <div className="border-t border-white/25 pt-6 text-center lg:border-0 lg:pt-0 lg:text-left">
          <h2 className={heading}>Helpful Links</h2>
          <ul className="mt-5 space-y-3 text-[16px] text-white/90">
            <li><Link href="/products" className="hover:text-gold">Products</Link></li>
            <li><Link href="/services" className="hover:text-gold">All Services</Link></li>
            <li><Link href="/pricing" className="hover:text-gold">Services &amp; Prices</Link></li>
            <li><Link href="/#guides" className="hover:text-gold">Hair Care Guides</Link></li>
            <li><Link href="/#policy" className="hover:text-gold">Salon Policy &amp; Hours</Link></li>
            <li><Link href="/book" className="hover:text-gold">Book An Appointment</Link></li>
            <li><Link href="/guides" className="hover:text-gold">Hair Care Guides</Link></li>
            <li><Link href="/contact" className="hover:text-gold">Contact &amp; Location</Link></li>
            <li>
              <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="hover:text-gold">
                Leave a Google Review
              </a>
            </li>
          </ul>
        </div>

        <div className="border-t border-white/25 pt-6 text-center lg:border-0 lg:pt-0 lg:text-left">
          <h2 className={heading}>Services</h2>
          <ul className="mt-5 space-y-3 text-[16px] text-white/90">
            {PILLARS.map((p) => (
              <li key={p.id}>
                <Link href={`/services/${p.id}`} className="hover:text-gold">{p.title}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 border-t border-white/20 px-6 py-10 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <Logo light />
        <ul className="space-y-3 text-[17px]">
          <li className="flex gap-3">
            <PinIcon className="mt-0.5 shrink-0" width={22} height={22} />
            <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-gold">
              {BUSINESS.address}
            </a>
          </li>
          <li className="flex gap-3">
            <PhoneIcon className="mt-0.5 shrink-0" width={22} height={22} />
            <span>
              <a href={`tel:${BUSINESS.phoneTel}`} className="underline underline-offset-4 hover:text-gold">
                {BUSINESS.phoneDisplay}
              </a>
              {" / "}
              <a href={`tel:${BUSINESS.phone2Tel}`} className="underline underline-offset-4 hover:text-gold">
                {BUSINESS.phone2Display}
              </a>
            </span>
          </li>
          <li className="flex gap-3">
            <WhatsAppIcon className="mt-0.5 shrink-0" width={22} height={22} />
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-gold">
              Chat with the front desk
            </a>
          </li>
          <li className="flex flex-wrap gap-x-5 gap-y-2 pl-[34px] text-[15px]">
            {(
              [
                ["Instagram", BUSINESS.social.instagram],
                ["Facebook", BUSINESS.social.facebook],
                ["TikTok", BUSINESS.social.tiktok],
              ] as const
            ).map(([label, acct]) => (
              <a key={label} href={acct.url} target="_blank" rel="noopener noreferrer" className="hover:text-gold">
                {label} <span className="text-white/70">@{acct.handle}</span>
              </a>
            ))}
          </li>
        </ul>
      </div>

      </div>
      <div className="bg-mist px-6 py-6 text-center text-[14px] leading-relaxed text-ink/80">
        <p>
          {BUSINESS.payment}. Mobile Money: {BUSINESS.momo.number} ({BUSINESS.momo.name}). Online deposits by card or
          Mobile Money through Paystack.
        </p>
        <p className="mt-1">In partnership with {BUSINESS.partner}.</p>
      </div>
      <div className="bg-ink px-6 py-4 text-center text-[14px] text-white/85">
        {BUSINESS.shortName}™, All Rights Reserved. © {new Date().getFullYear()}
      </div>
    </footer>
  );
}
