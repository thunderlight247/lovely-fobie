import Link from "next/link";
import { removeReviewAction, saveReviewAction, setReviewVisibleAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";
import { Empty, PageTitle, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";
import { listReviews, reviewMonth, type ReviewRow } from "@/lib/server/reviews";

function Stars({ n }: { n: number }) {
  return (
    <span className="text-gold" aria-label={`${n} out of 5 stars`}>
      {"★".repeat(n)}
      <span className="text-ink/20">{"★".repeat(5 - n)}</span>
    </span>
  );
}

function ReviewFields({ review }: { review?: ReviewRow }) {
  const key = review?.id ?? "new";
  return (
    <ActionForm action={saveReviewAction} className="space-y-3">
      {review && <input type="hidden" name="id" value={review.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
        <div>
          <label htmlFor={`author-${key}`} className={labelClass}>
            Reviewer&apos;s name (as on Google)
          </label>
          <input id={`author-${key}`} name="author" required maxLength={80} defaultValue={review?.author} className={inputClass} placeholder="e.g. Ama M." />
        </div>
        <div>
          <label htmlFor={`rating-${key}`} className={labelClass}>
            Stars
          </label>
          <select id={`rating-${key}`} name="rating" defaultValue={review?.rating ?? 5} className={inputClass}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)} ({n})
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`body-${key}`} className={labelClass}>
          Review text <span className="font-normal text-ink/60">(copy it exactly from Google; don&apos;t change the words)</span>
        </label>
        <textarea id={`body-${key}`} name="body" required maxLength={1200} rows={4} defaultValue={review?.body} className={inputClass} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`date-${key}`} className={labelClass}>
            Month posted
          </label>
          <input id={`date-${key}`} name="reviewDate" type="month" defaultValue={review?.review_date?.slice(0, 7) ?? ""} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`service-${key}`} className={labelClass}>
            Service <span className="font-normal text-ink/60">(optional)</span>
          </label>
          <input id={`service-${key}`} name="service" maxLength={80} defaultValue={review?.service ?? ""} className={inputClass} placeholder="e.g. Scalp treatment" />
        </div>
        <div>
          <label htmlFor={`sort-${key}`} className={labelClass}>
            Order <span className="font-normal text-ink/60">(lower shows first)</span>
          </label>
          <input id={`sort-${key}`} name="sortOrder" type="number" min={0} max={999} defaultValue={review?.sort_order ?? 0} className={inputClass} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-[14px] font-semibold">
        <input type="checkbox" name="visible" defaultChecked={review ? review.visible === 1 : true} className="size-5 accent-[var(--color-forest)]" />
        Show on the website
      </label>
      <SubmitButton>{review ? "Save review" : "Add review"}</SubmitButton>
    </ActionForm>
  );
}

/** A review a client left on the website: the owner approves or hides it, but never edits the words. */
function ClientReviewItem({ review: r }: { review: ReviewRow }) {
  return (
    <li className={`py-3 ${r.visible ? "" : "bg-gold/10"}`}>
      <div className="flex flex-wrap items-start gap-3 p-2">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">
            {r.author} <Stars n={r.rating} />
            <span className="ml-2 rounded bg-tint px-1.5 text-[11px] font-bold uppercase text-forest-deep">Client review</span>
            {!r.visible && <span className="ml-2 rounded bg-mist px-1.5 text-[11px] font-bold uppercase text-ink/60">Not shown</span>}
          </span>
          <span className="block text-[14px] text-ink/80">“{r.body}”</span>
          <span className="block text-[12px] text-ink/55">
            {[reviewMonth(r.review_date), r.service].filter(Boolean).join(" · ")}
            {r.booking_id && (
              <>
                {" · "}
                <Link href={`/admin/bookings/${r.booking_id}`} className="font-bold text-forest hover:underline">
                  Booking #{r.booking_id}
                </Link>
              </>
            )}
          </span>
        </span>
        <div className="flex shrink-0 gap-2">
          <form action={setReviewVisibleAction}>
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="visible" value={r.visible ? "0" : "1"} />
            <SubmitButton variant={r.visible ? "quiet" : undefined} pendingText="…" className="min-h-9 px-3 text-[13px]">
              {r.visible ? "Hide" : "Approve & Show"}
            </SubmitButton>
          </form>
          <form action={removeReviewAction}>
            <input type="hidden" name="id" value={r.id} />
            <SubmitButton variant="danger" pendingText="…" className="min-h-9 px-3 text-[13px]">
              Remove
            </SubmitButton>
          </form>
        </div>
      </div>
    </li>
  );
}

export default async function ReviewsAdminPage() {
  await requireStaff("owner");
  const [rows, { settings }] = await Promise.all([listReviews(getDb()!), getCatalog()]);
  const shown = rows.filter((r) => r.visible === 1).length;
  const waiting = rows.filter((r) => r.source === "client" && r.visible !== 1);
  const listed = rows.filter((r) => !(r.source === "client" && r.visible !== 1));
  return (
    <>
      <PageTitle
        title="Reviews"
        subtitle={
          <>
            Clients can review their visit from their booking link once you mark it completed; approve the ones to show. You can also copy
            real reviews from the salon&apos;s Google profile ({shown} showing, up to 6 appear on the home page).{" "}
            <a href={settings.contact.googleProfileUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-forest hover:underline">
              Open the Google profile
            </a>
          </>
        }
      />
      <Panel title={`Client reviews waiting for approval (${waiting.length})`}>
        {waiting.length ? (
          <ul className="divide-y divide-line">
            {waiting.map((r) => (
              <ClientReviewItem key={r.id} review={r} />
            ))}
          </ul>
        ) : (
          <Empty>No client reviews waiting. Clients can leave one from their booking link after you mark the visit completed.</Empty>
        )}
      </Panel>
      <Panel title="Add a Google review">
        <ReviewFields />
      </Panel>
      <Panel title="Reviews">
        {listed.length ? (
          <ul className="divide-y divide-line">
            {listed.map((r) =>
              r.source === "client" ? (
                <ClientReviewItem key={r.id} review={r} />
              ) : (
              <li key={r.id} className={`py-3 ${r.visible ? "" : "opacity-70"}`}>
                <details className="group">
                  <summary className="lf-btn flex cursor-pointer list-none items-start gap-3 rounded-md p-2 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">
                        {r.author} <Stars n={r.rating} />
                        {!r.visible && <span className="ml-2 rounded bg-mist px-1.5 text-[11px] font-bold uppercase text-ink/60">Hidden</span>}
                      </span>
                      <span className="line-clamp-2 block text-[14px] text-ink/75">“{r.body}”</span>
                      <span className="block text-[12px] text-ink/55">{[reviewMonth(r.review_date), r.service].filter(Boolean).join(" · ")}</span>
                    </span>
                    <svg viewBox="0 0 20 20" className="lf-chevron mt-1 size-5 shrink-0 text-ink/50 group-open:rotate-180" fill="currentColor" aria-hidden>
                      <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
                    </svg>
                  </summary>
                  <div className="mt-3 space-y-3 rounded-lg bg-mist p-3">
                    <ReviewFields review={r} />
                    <form action={removeReviewAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <SubmitButton variant="danger" pendingText="Removing…">
                        Remove from website
                      </SubmitButton>
                    </form>
                  </div>
                </details>
              </li>
              ),
            )}
          </ul>
        ) : (
          <Empty>No reviews yet. Add your favourite Google reviews above and they appear on the home page.</Empty>
        )}
      </Panel>
    </>
  );
}
