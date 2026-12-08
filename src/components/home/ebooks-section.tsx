import Image from "@/components/ui/image";
import { ebookRequestUrl } from "@/lib/ebooks";
import { getCatalog } from "@/lib/server/catalog";
import { Reveal } from "@/components/ui/reveal";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";

/** Reference "e-book" block: three covers, what's inside, request on WhatsApp. */
export async function EbooksSection({ className = "bg-white" }: { className?: string }) {
  const { ebooks } = await getCatalog();
  return (
    <section id="guides" className={`scroll-mt-24 px-6 py-16 lg:px-10 lg:py-20 ${className}`}>
      <Reveal stagger className="mx-auto max-w-[760px] text-center">
        <p className="eyebrow">Hair Care Guides</p>
        <h2 className="section-title mt-2">Take Our Care Home With You</h2>
        <p className="mx-auto mt-4 max-w-[640px] text-[17px] leading-[26px]">
          Our own illustrated guides turn what we do in the studio into simple routines you can follow at home, with
          space to track your progress.
        </p>
      </Reveal>
      <ul className="mx-auto mt-12 grid max-w-[1200px] gap-10 md:grid-cols-3 md:gap-8">
        {ebooks.map((book, i) => (
          <li key={book.slug}>
            <Reveal order={i} className="flex h-full flex-col items-center text-center">
              <a
                href={ebookRequestUrl(book)}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block w-[230px] transition-transform duration-300 hover:-translate-y-1.5"
                aria-label={`Request ${book.title} on WhatsApp`}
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
              </a>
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
              <div className="mt-auto w-full pt-6">
                <a
                  href={ebookRequestUrl(book)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary w-full max-w-[280px] py-3"
                >
                  <WhatsAppIcon width={16} height={16} /> Get Your Copy
                </a>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
