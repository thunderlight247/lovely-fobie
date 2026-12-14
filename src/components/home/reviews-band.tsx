import { BUSINESS } from "@/lib/site";
import { getCatalog } from "@/lib/server/catalog";
import { publishedReviews, reviewMonth } from "@/lib/server/reviews";
import { Reveal } from "@/components/ui/reveal";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2.1-1.9 3.2-4.8 3.2-8.2z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.7 14a6.6 6.6 0 0 1 0-4.2V7H2a11 11 0 0 0 0 9.9z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7l3.7 2.9C6.6 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}

export async function ReviewsBand() {
  const [{ contact }, reviews] = await Promise.all([getCatalog().then((c) => c.settings), publishedReviews(6)]);
  return (
    <section className="bg-mist px-6 pb-16 pt-4 lg:px-10" aria-labelledby="reviews-title">
      <Reveal className="mx-auto max-w-[1100px] border border-line bg-white p-8 text-center shadow-[0_6px_26px_rgb(61_90_77/0.09)] sm:p-12">
        <p className="eyebrow text-forest">Client Reviews</p>
        <h2 id="reviews-title" className="section-title mt-3">
          {!reviews.length ? "Loved By Clients Across Ho" : reviews.every((r) => r.source !== "client") ? "What Clients Say On Google" : "What Our Clients Say"}
        </h2>
        {reviews.length > 0 ? (
          <ul className="mt-8 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-col rounded-lg border border-line bg-mist/40 p-5">
                <figure className="flex flex-1 flex-col">
                  <p className="text-[18px] tracking-wide text-gold" aria-label={`${r.rating} out of 5 stars`}>
                    {"★".repeat(r.rating)}
                    <span className="text-ink/20">{"★".repeat(5 - r.rating)}</span>
                  </p>
                  <blockquote className="mt-2 flex-1 text-[15px] leading-relaxed text-ink/85">
                    <p className="line-clamp-[8]">“{r.body}”</p>
                  </blockquote>
                  <figcaption className="mt-4 flex items-center gap-2 text-[13px]">
                    {r.source === "client" ? <span aria-hidden className="text-[16px] text-forest">✓</span> : <GoogleMark />}
                    <span>
                      <span className="font-bold text-ink">{r.author}</span>
                      <span className="block text-ink/60">
                        {[r.source === "client" ? "Verified client" : "Google review", reviewMonth(r.review_date), r.service].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mx-auto mt-4 max-w-2xl text-[16px] leading-relaxed text-ink/85">
            Visited <strong>{BUSINESS.fullName}</strong>? Your feedback helps new clients find trusted hair, scalp, and makeup care, and
            helps us keep raising the bar.
          </p>
        )}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {reviews.length > 0 && contact.googleProfileUrl && (
            <a href={contact.googleProfileUrl} target="_blank" rel="noopener noreferrer" className="btn-light w-full max-w-[280px] border-forest text-forest">
              Read All Reviews On Google
            </a>
          )}
          <a href={contact.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-primary w-full max-w-[280px]">
            Leave A Google Review
          </a>
        </div>
        {reviews.length > 0 && (
          <p className="mt-4 text-[12px] text-ink/55">
            Google reviews are copied word for word from our Google Business Profile with the reviewers&apos; public names. Verified client
            reviews come from clients after a completed visit.
          </p>
        )}
      </Reveal>
    </section>
  );
}
