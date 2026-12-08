import Image from "@/components/ui/image";
import Link from "next/link";
import { DEFAULT_BOOKING_TEXT, whatsappHref } from "@/lib/site-settings";
import { Reveal } from "@/components/ui/reveal";
import { getCatalog, siteImage } from "@/lib/server/catalog";

const PATHS = [
  {
    title: "Book On WhatsApp",
    body: "Fill in a short form and we open a pre-written WhatsApp message to our front desk with your service, date, time and hair details. Send inspiration photos in the same chat.",
    slot: "home-booking-whatsapp",
    href: "whatsapp",
    external: true,
  },
  {
    title: "Secure With A Deposit",
    body: "Prefer a guaranteed slot? Pay a small deposit by card or Mobile Money through Paystack, then send your confirmed booking and payment reference to the front desk.",
    slot: "home-booking-deposit",
    href: "/book",
    external: false,
  },
] as const;

/** Two tall slate cards on mist (reference "challenges / workshops" block). */
export async function BookingPaths() {
  const photos = await Promise.all(PATHS.map((p) => siteImage(p.slot)));
  const { contact } = (await getCatalog()).settings;
  const hrefFor = (href: string) => (href === "whatsapp" ? whatsappHref(contact, DEFAULT_BOOKING_TEXT) : href);
  return (
    <section className="bg-mist px-6 pb-16 pt-6 lg:px-10">
      <div className="mx-auto grid max-w-[1200px] gap-4 md:grid-cols-2">
        {PATHS.map((p, i) => (
          <Reveal key={p.title} order={i} className="h-full">
            <article className="flex h-full flex-col bg-ink p-2.5 text-center text-white">
              <div className="relative aspect-[16/11] overflow-hidden">
                <Image src={photos[i].src} alt={photos[i].alt} fill sizes="(min-width:768px) 560px, 100vw" className="settle object-cover" />
              </div>
              <div className="flex flex-1 flex-col items-center px-4 pb-8 pt-12 sm:px-8">
                <h3 className="text-[30px] leading-tight tracking-[0.01em] sm:text-[34px]">{p.title}</h3>
                <p className="mt-4 text-[17px] leading-[22px] text-white/95">{p.body}</p>
                <div className="mt-auto w-full pt-7">
                  {p.external ? (
                    <a href={hrefFor(p.href)} target="_blank" rel="noopener noreferrer" className="btn-light w-full max-w-[300px] py-2.5">
                      Learn More
                    </a>
                  ) : (
                    <Link href={p.href} className="btn-light w-full max-w-[300px] py-2.5">
                      Learn More
                    </Link>
                  )}
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
