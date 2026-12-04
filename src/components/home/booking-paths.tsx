import Image from "next/image";
import Link from "next/link";
import { WHATSAPP_URL } from "@/lib/site";
import { Wave } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";

const PATHS = [
  {
    title: "Book On WhatsApp",
    body: "Fill in a short form and we open a pre-written WhatsApp message to our front desk with your service, date, time and hair details. Send inspiration photos in the same chat.",
    image: "/images/makeup-2.jpg",
    cta: "Start On WhatsApp",
    href: WHATSAPP_URL,
    external: true,
  },
  {
    title: "Secure With A Deposit",
    body: "Prefer a guaranteed slot? Pay a small deposit by card or Mobile Money through Paystack, then send your confirmed booking and payment reference to the front desk.",
    image: "/images/treatment-bridal.jpg",
    cta: "Pay A Deposit",
    href: "/contact",
    external: false,
  },
] as const;

/** Two slate cards on mist (rea-notes §2 row 8). */
export function BookingPaths() {
  return (
    <section className="bg-white">
      <Wave className="-mb-px text-mist" />
      <div className="bg-mist px-5 pb-16 pt-8 lg:px-10 lg:pb-24">
        <Reveal>
          <h2 className="section-title text-center">Two Ways To Book</h2>
        </Reveal>
        <div className="mx-auto mt-10 grid max-w-[1200px] gap-6 md:grid-cols-2">
          {PATHS.map((p, i) => (
            <Reveal key={p.title} order={i} className="h-full">
              <article className="flex h-full flex-col bg-ink p-3 text-center text-white">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image src={p.image} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
                </div>
                <div className="flex flex-1 flex-col items-center px-4 pb-6 pt-8 sm:px-8">
                  <h3 className="text-[30px] leading-tight sm:text-[34px]">{p.title}</h3>
                  <p className="mt-4 leading-relaxed text-white/90">{p.body}</p>
                  <div className="mt-auto w-full pt-7">
                    {p.external ? (
                      <a href={p.href} target="_blank" rel="noopener noreferrer" className="btn-light w-full max-w-[220px]">
                        {p.cta}
                      </a>
                    ) : (
                      <Link href={p.href} className="btn-light w-full max-w-[220px]">
                        {p.cta}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
