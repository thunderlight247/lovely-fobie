import { BUSINESS } from "@/lib/site";
import { getCatalog } from "@/lib/server/catalog";
import { Reveal } from "@/components/ui/reveal";

export async function ReviewsBand() {
  const { contact } = (await getCatalog()).settings;
  return (
    <section className="bg-mist px-6 pb-16 pt-4 lg:px-10">
      <Reveal className="mx-auto max-w-[1100px] border border-line bg-white p-8 text-center shadow-[0_6px_26px_rgb(61_90_77/0.09)] sm:p-12">
        <p className="eyebrow text-forest">Client Reviews</p>
        <div aria-hidden className="mt-3 flex justify-center gap-1.5 text-xl text-gold">
          {"★★★★★".split("").map((star, idx) => (
            <span key={idx}>{star}</span>
          ))}
        </div>
        <h2 className="section-title mt-3">Loved By Clients Across Ho</h2>
        <p className="mx-auto mt-4 max-w-2xl text-[16px] leading-relaxed text-ink/85">
          Visited <strong>{BUSINESS.fullName}</strong>? Your feedback helps new clients find trusted hair, scalp, and
          makeup care—and helps us keep raising the bar.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={contact.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full max-w-[280px]"
          >
            Leave A Google Review
          </a>
        </div>
      </Reveal>
    </section>
  );
}
