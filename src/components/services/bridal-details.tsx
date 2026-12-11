import Link from "next/link";
import { BRIDAL_PACKAGE_NOTES, BRIDAL_TERMS, type BridalTierRow } from "@/lib/bridal";
import { getCatalog } from "@/lib/server/catalog";

function BridalTierTable({ title, rows }: { title: string; rows: readonly BridalTierRow[] }) {
  return (
    <div className="min-w-0 bg-white p-5 shadow-[0_6px_26px_rgb(61_90_77/0.10)] sm:p-8">
      <div className="border-b-2 border-forest pb-3">
        <h3 className="text-[24px] leading-tight text-forest sm:text-[26px]">{title}</h3>
        <p className="mt-1 text-xs uppercase tracking-[0.08em] text-ink/60">
          Regular vs. High End Products
        </p>
      </div>

      {/* Phones: one card per service */}
      <ul className="mt-4 divide-y divide-tint sm:hidden">
        {rows.map((row) => (
          <li key={row.service} className="py-3">
            <p className="font-medium text-ink">
              {row.service}
              {row.duration && (
                <span className="ml-2 inline-block rounded-[3px] bg-mist px-1.5 py-0.5 text-[11px] font-semibold text-ink/70">{row.duration}</span>
              )}
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-[14px]">
              <div className="rounded-md bg-mist px-3 py-2">
                <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink/60">Regular</dt>
                <dd className="font-semibold text-forest">{row.regular}</dd>
              </div>
              <div className="rounded-md bg-mist px-3 py-2">
                <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink/60">High End</dt>
                <dd className="font-semibold text-ink">{row.highEnd}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <div className="mt-4 hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[460px] text-left text-[15px]">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-[0.08em] text-ink/65">
              <th className="py-2.5 pr-4 font-bold">Service</th>
              <th className="py-2.5 px-3 font-bold text-forest">Regular</th>
              <th className="py-2.5 pl-3 font-bold text-ink">High End Products</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.service} className="border-b border-tint last:border-0">
                <td className="py-3 pr-4">
                  <span className="font-medium text-ink">{row.service}</span>
                  {row.duration && (
                    <span className="ml-2 inline-block rounded-[3px] bg-mist px-1.5 py-0.5 text-[11px] font-semibold text-ink/70">
                      {row.duration}
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 font-semibold text-forest">{row.regular}</td>
                <td className="py-3 pl-3 font-semibold text-ink">{row.highEnd}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Prices come from the catalogue, so Studio Desk edits show here. */
export async function BridalDetails() {
  const { bridal } = await getCatalog();
  return (
    <section id="bridal-prices" className="scroll-mt-24 bg-mist px-5 py-14 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1300px] space-y-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Enhancing Your Beauty For Your Special Day</p>
          <h2 className="section-title mt-2">Bridal Makeup Price List &amp; Packages</h2>
          <p className="mt-3 text-[16px] leading-relaxed text-ink/85">
            Choose between our Regular studio kit or High End luxury products for Traditional and White Wedding looks.
          </p>
        </div>

        {/* 1 & 2: Traditional & White Wedding Tables */}
        <div className="grid gap-8 lg:grid-cols-2">
          <BridalTierTable title="1. Traditional Wedding Makeup" rows={bridal.traditional} />
          <BridalTierTable title="2. White Wedding Makeup" rows={bridal.whiteWedding} />
        </div>

        {/* 3 & 4: Packages + Additional Services */}
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] [&>*]:min-w-0">
          <div className="bg-white p-6 shadow-[0_6px_26px_rgb(61_90_77/0.10)] sm:p-8">
            <div className="border-b-2 border-forest pb-3">
              <h3 className="text-[24px] leading-tight text-forest sm:text-[26px]">3. Bridal Makeup Packages</h3>
              <p className="mt-1 text-sm text-ink/75">
                Designed for brides who want a coordinated same-day experience.
              </p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {bridal.packages.map((pkg) => (
                <div key={`${pkg.name}-${pkg.tier}`} className="flex flex-col justify-between border border-line bg-mist/50 p-4">
                  <div>
                    <span className="inline-block rounded-[3px] bg-gold/25 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold-ink">
                      {pkg.tier}
                    </span>
                    <h4 className="mt-2 font-sans text-lg font-bold text-ink">{pkg.name}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-ink/80">{pkg.included}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    <span className="text-lg font-bold text-forest">{pkg.price}</span>
                    <Link
                      href={pkg.name.toLowerCase().includes("luxury") ? "/book/bridal/bridal-luxury" : "/book/bridal/bridal-makeup-deluxe"}
                      className="text-xs font-bold uppercase tracking-[0.12em] text-forest underline underline-offset-4 hover:text-ink"
                    >
                      Select →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            <ul className="mt-5 space-y-1.5 border-l-4 border-gold bg-mist p-4 text-sm text-ink/85">
              {BRIDAL_PACKAGE_NOTES.map((note) => (
                <li key={note}>• {note}</li>
              ))}
            </ul>
          </div>

          <div className="bg-white p-6 shadow-[0_6px_26px_rgb(61_90_77/0.10)] sm:p-8">
            <div className="border-b-2 border-forest pb-3">
              <h3 className="text-[24px] leading-tight text-forest sm:text-[26px]">4. Additional Bridal Services</h3>
            </div>
            <ul className="mt-3">
              {bridal.addons.map((addon) => (
                <li key={addon.service} className="flex items-baseline gap-3 border-b border-tint py-3 last:border-0">
                  <span className="text-[15px] leading-snug text-ink">{addon.service}</span>
                  <span aria-hidden className="min-w-4 flex-1 border-b border-dotted border-ink/25" />
                  <span className="shrink-0 text-sm font-semibold text-forest">{addon.price}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 bg-mist p-3.5 text-[13px] leading-relaxed text-ink/80">
              Travel charges, early-morning fees, and other extras are communicated clearly before your booking is confirmed.
            </p>
          </div>
        </div>

        {/* 5: Bridal Terms & Conditions */}
        <div className="bg-white p-6 shadow-[0_6px_26px_rgb(61_90_77/0.10)] sm:p-10">
          <div className="border-b-2 border-forest pb-4 text-center sm:text-left">
            <p className="eyebrow">5. Bridal Booking Policy</p>
            <h3 className="mt-1 text-[26px] leading-tight text-forest sm:text-[30px]">
              Bridal Makeup Terms &amp; Conditions
            </h3>
            <p className="mt-2 text-sm text-ink/80">
              Please read and agree to these terms before confirming a bridal booking (50% deposit secures your wedding date).
            </p>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {BRIDAL_TERMS.map((term) => (
              <div key={term.number} className="border border-tint bg-mist/35 p-4">
                <h4 className="font-sans text-sm font-bold uppercase tracking-[0.06em] text-forest">
                  {term.number}. {term.title}
                </h4>
                <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-ink/85">
                  {term.points.map((pt) => (
                    <li key={pt}>• {pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
