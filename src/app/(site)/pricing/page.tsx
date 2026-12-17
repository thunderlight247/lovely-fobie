import type { Metadata } from "next";
import Image from "@/components/ui/image";
import Link from "next/link";
import { PRICE_LIST_INTRO } from "@/lib/price-list";
import { getCatalog, siteImage } from "@/lib/server/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { Wave } from "@/components/ui/decor";
import { MAIN_HOME_PATH, SHOWCASE_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Services & Prices | Lovely Fobie Glam & Health Consult",
  description:
    "Full price list for hair treatments, washing, protective styling, monthly bundles, locs and makeup at Lovely Fobie Glam & Health Consult, Ho.",
};

export default async function PricingPage() {
  const { priceGroups, settings } = await getCatalog();
  const bandPhoto = await siteImage("pricing-band");
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Services & Prices" }]} title="Services & Prices">
        {PRICE_LIST_INTRO} Prices marked &ldquo;from&rdquo; depend on your hair length and density; we confirm the
        final price before we start.
      </PageHeader>

      <section className="px-5 pb-16 lg:px-10">
        <div className="mx-auto max-w-[1200px] columns-1 gap-6 md:columns-2 [&>*]:mb-6">
          {priceGroups.map((group, i) => (
            <Reveal key={group.id} order={i % 2} className="break-inside-avoid">
              <article id={group.id} className="scroll-mt-28 bg-white p-6 shadow-[0_6px_26px_rgb(61_90_77/0.12)] sm:p-8">
                <div className="flex items-end justify-between gap-4 border-b-2 border-forest pb-3">
                  <h2 className="text-[26px] leading-tight text-forest">{group.title}</h2>
                  <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.08em] text-ink/60">
                    {group.priceLabel ?? "Price"}
                  </span>
                </div>
                <ul className="mt-2">
                  {group.items.map((item) => (
                    <li key={item.key ?? item.name} className="flex items-baseline gap-3 border-b border-tint py-3 last:border-0">
                      <span className="text-[15px] leading-snug">
                        {item.name}
                        {item.note?.split(" · ").map((note) => (
                          <span
                            key={note}
                            className={`ml-2 inline-block whitespace-nowrap rounded-[3px] px-1.5 align-[1px] text-[11px] font-bold uppercase leading-5 tracking-wide ${
                              /free/i.test(note) ? "bg-forest text-white" : "bg-gold/25 text-gold-ink"
                            }`}
                          >
                            {note}
                          </span>
                        ))}
                      </span>
                      <span aria-hidden className="min-w-4 flex-1 border-b border-dotted border-ink/25" />
                      <span className="shrink-0 font-semibold text-forest">{item.price}</span>
                    </li>
                  ))}
                </ul>
                {group.footnote && <p className="mt-4 bg-mist p-3 text-[13px] leading-relaxed text-ink/85">{group.footnote}</p>}
                {group.href && (
                  <Link href={group.href} className="mt-4 inline-block text-sm font-semibold text-forest underline-offset-4 hover:underline">
                    About these services →
                  </Link>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <Wave className="-mb-px h-16 text-forest sm:h-24" />
        <div className="bg-forest px-6 pb-14 pt-4 text-white lg:px-10">
          <div className="mx-auto grid max-w-[1100px] items-center gap-10 md:grid-cols-[1fr_360px]">
            <Reveal stagger className="text-center md:text-left">
              <h2 className="text-[34px] leading-tight sm:text-[40px]">Ready To Book?</h2>
              <p className="mt-4 text-[17px] leading-[26px] text-white/90">
                Book on our website and pay 50% by Mobile Money or card to secure your appointment. The balance is paid at
                the studio, by cash or Mobile Money:
              </p>
              <p className="mt-4 inline-block border border-white/30 bg-white/10 px-5 py-3 text-left">
                <span className="block text-[12px] font-bold uppercase tracking-[0.08em] text-white/75">Mobile Money</span>
                <span className="block text-[22px] font-semibold tracking-wide">{settings.contact.momoNumber}</span>
                <span className="block text-sm text-white/85">Name: {settings.contact.momoName}</span>
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row md:justify-start">
                <Link href="/book" className="btn-primary px-8 py-3.5">
                  Book An Appointment
                </Link>
                <Link href={`${SHOWCASE_PATH}#policy`} className="btn-light px-8 py-3.5">
                  Studio Policies
                </Link>
              </div>
            </Reveal>
            <Reveal variant="zoom" order={1} className="relative mx-auto aspect-[4/5] w-full max-w-[360px] overflow-hidden border-[6px] border-white shadow-xl">
              <Image src={bandPhoto.src} alt={bandPhoto.alt} fill sizes="360px" className="settle object-cover" />
            </Reveal>
          </div>
        </div>
        <Wave flip className="-mt-px h-16 text-forest sm:h-24" />
      </section>
    </>
  );
}
