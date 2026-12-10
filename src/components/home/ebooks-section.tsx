import Image from "@/components/ui/image";
import Link from "next/link";
import { getCatalog } from "@/lib/server/catalog";
import { Reveal } from "@/components/ui/reveal";
import { CheckIcon } from "@/components/ui/icons";

const CONSULTATION_SLUG = "online-hair-consultation";

/**
 * The three hair care guides. They are not sold or shown in full: clients get
 * them after an online consultation, when the studio sends a private link.
 */
export async function EbooksSection({ className = "bg-white", heading = true }: { className?: string; heading?: boolean }) {
  const { ebooks, treatments } = await getCatalog();
  const consultation = treatments.find((t) => t.slug === CONSULTATION_SLUG);
  return (
    <section id="guides" className={`scroll-mt-24 px-6 py-16 lg:px-10 lg:py-20 ${className}`}>
      {heading && (
      <Reveal stagger className="mx-auto max-w-[760px] text-center">
        <p className="eyebrow">Hair Care Guides</p>
        <h2 className="section-title mt-2">Take Our Care Home With You</h2>
        <p className="mx-auto mt-4 max-w-[640px] text-[17px] leading-[26px]">
          Our own illustrated guides turn what we do in the studio into simple routines you can follow at home, with
          space to track your progress. All three come with our online hair consultation.
        </p>
      </Reveal>
      )}
      <ul className="mx-auto mt-12 grid max-w-[1200px] gap-10 md:grid-cols-3 md:gap-8">
        {ebooks.map((book, i) => (
          <li key={book.slug}>
            <Reveal order={i} className="flex h-full flex-col items-center text-center">
              <Link
                href="/online-consultation"
                className="group relative block w-[230px] transition-transform duration-300 hover:-translate-y-1.5"
                aria-label={`About ${book.title}`}
              >
                <span aria-hidden className="absolute inset-y-2 -right-2 w-full rounded-r-[4px] bg-tint shadow-md" />
                <Image
                  src={book.cover}
                  alt={`Cover of ${book.title}`}
                  width={700}
                  height={962}
                  sizes="230px"
                  className="relative rounded-[3px] shadow-[0_14px_30px_rgb(15_59_39/0.25)] ring-1 ring-black/5"
                />
                <span className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-forest-deep/90 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-white shadow">
                  <LockIcon /> With consultation
                </span>
              </Link>
              <h3 className="mt-7 text-[24px] leading-tight">{book.title}</h3>
              <p className="mt-1 text-[12px] font-bold uppercase tracking-[0.1em] text-ink/55">{book.pages} pages · PDF</p>
              <p className="mt-3 max-w-[340px] text-[15px] leading-relaxed text-ink/85">{book.blurb}</p>
              <ul className="mt-4 space-y-1.5 text-left text-[14px]">
                {book.inside.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-forest" strokeWidth={2.4} />
                    {line}
                  </li>
                ))}
              </ul>
            </Reveal>
          </li>
        ))}
      </ul>

      <Reveal className="mx-auto mt-14 max-w-[760px] rounded-[6px] bg-mist p-6 text-center sm:p-8">
        <p className="eyebrow">How to get the guides</p>
        <h3 className="mt-2 text-[26px] leading-tight sm:text-[30px]">Book An Online Hair Consultation</h3>
        <p className="mx-auto mt-3 max-w-[560px] text-[16px] leading-relaxed text-ink/85">
          Pay for your consultation{consultation ? ` (${consultation.priceGuide.split("·")[0].trim()})` : ""} and your private page opens
          straight away: fill in your consultation form and read all three guides. Then we arrange your call by WhatsApp video,
          Google Meet or phone.
        </p>
        <Link href={`/book/hair/${CONSULTATION_SLUG}`} className="btn-primary mt-6 w-full max-w-[320px] py-3.5">
          Book & Pay For A Consultation
        </Link>
      </Reveal>
    </section>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
