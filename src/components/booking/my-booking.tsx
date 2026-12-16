"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { MAX_SERVICES, addOnProblem, estimateSelection, orderServices, selectionName, type BookingSelection } from "@/lib/booking-selection";
import { isAddOn, isFirstVisitFree } from "@/lib/add-ons";
import { ServiceBadges } from "@/components/ui/service-badges";
import { HAIR_CHARGE_NOTE, STYLING_SERVICE } from "@/lib/deposits";
import { formatGhs } from "@/lib/products";
import { NO_STYLE, OTHER_STYLE, canAddStyling, type StyleOption } from "@/lib/styling";

export interface MyBookingService {
  slug: string;
  name: string;
  category: string;
  categoryTitle: string;
  priceGuide: string;
  depositAmount: number;
  basePrice?: number;
}

interface Props {
  token: string;
  booking: {
    serviceName: string;
    date: string | null;
    time: string | null;
    status: string;
    /** Pesewas */
    depositPaid: number;
    discountPercent: number;
    promoName: string | null;
  };
  selection: BookingSelection | null;
  edit: { open: boolean; closesOn: string | null; reason?: string };
  services: MyBookingService[];
  styles: StyleOption[];
  review: { rating: number; body: string; author: string; visible: boolean } | null;
  suggestedName: string;
  googleReviewUrl: string | null;
  whatsappUrl: string;
}

const STATUS_TEXT: Record<string, string> = {
  new: "Waiting for confirmation",
  confirmed: "Confirmed",
  completed: "Completed",
  no_show: "Closed",
  cancelled: "Cancelled",
};

function prettyDate(iso: string | null): string {
  if (!iso) return "Date to be agreed";
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

const fieldClass =
  "w-full rounded-md border border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export function MyBooking(p: Props) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Summary {...p} />
      {p.booking.status === "completed" ? <ReviewPanel {...p} /> : <ServicesPanel {...p} />}
      <p className="text-center">
        <a href={p.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[14px] font-bold text-forest hover:underline">
          <WhatsAppIcon width={16} height={16} /> Questions? Chat with us on WhatsApp
        </a>
      </p>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white p-5 shadow-[0_6px_30px_rgb(61_90_77/0.14)] sm:p-8">
      <h2 className="mb-4 text-[24px] leading-tight text-forest-deep sm:text-[28px]">{title}</h2>
      {children}
    </section>
  );
}

function Summary({ booking: b }: Props) {
  return (
    <Card title="Your booking">
      <dl className="divide-y divide-line rounded-lg border border-line text-[15px]">
        <Row label="Services">{b.serviceName}</Row>
        <Row label="Date">{prettyDate(b.date)}</Row>
        {b.time && <Row label="Time">{b.time}</Row>}
        <Row label="Status">{STATUS_TEXT[b.status] ?? b.status}</Row>
        {b.depositPaid > 0 && <Row label="Paid online">{formatGhs(b.depositPaid / 100)}</Row>}
        {b.discountPercent > 0 && (
          <Row label="Discount">
            {b.promoName ?? "Promotion"}: {b.discountPercent}% off your services
          </Row>
        )}
      </dl>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <dt className="w-28 shrink-0 text-[13px] font-bold text-ink/60">{label}</dt>
      <dd className="min-w-0 flex-1 break-words">{children}</dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Change or add services                                              */
/* ------------------------------------------------------------------ */

function ServicesPanel({ token, booking, selection, edit, services, styles }: Props) {
  const router = useRouter();
  const initial = useMemo<BookingSelection>(() => selection ?? { services: [] }, [selection]);
  const [chosen, setChosen] = useState<string[]>(initial.services);
  const [style, setStyle] = useState<string>(initial.style ?? "");
  const [adding, setAdding] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!edit.open) {
    return (
      <Card title="Change your services">
        <p className="text-[15px] leading-relaxed text-ink/80">{edit.reason ?? "This booking is closed for changes."}</p>
        {booking.status !== "cancelled" && (
          <p className="mt-3 text-[14px] text-ink/70">Once the studio marks your visit complete, you can come back here to review it.</p>
        )}
      </Card>
    );
  }
  if (!selection) {
    return (
      <Card title="Change your services">
        <p className="text-[15px] leading-relaxed text-ink/80">This booking can only be changed by the studio. Message us on WhatsApp and we will update it.</p>
      </Card>
    );
  }

  const current: BookingSelection = { services: chosen, style: style || undefined };
  const styled = chosen.some((slug) => {
    const s = services.find((x) => x.slug === slug);
    return s ? canAddStyling(s) : false;
  });
  const needsStyle = chosen[0] === STYLING_SERVICE;
  const dirty = JSON.stringify(chosen) !== JSON.stringify(initial.services) || (style || "") !== (initial.style ?? "");
  const estimate = estimateSelection({ services: chosen, style: styled ? style || undefined : undefined }, services, styles, booking.discountPercent);
  const paid = booking.depositPaid / 100;
  const groups = [...new Set(services.map((s) => s.categoryTitle))];

  function remove(slug: string) {
    setSaved(false);
    setChosen((c) => c.filter((s) => s !== slug));
  }
  function add(slug: string) {
    setSaved(false);
    setAdding("");
    if (slug && !chosen.includes(slug)) setChosen((c) => orderServices([...c, slug]).slice(0, MAX_SERVICES));
  }

  async function save() {
    setError(null);
    if (!chosen.length) return setError("Please keep at least one service.");
    const problem = addOnProblem(chosen, services);
    if (problem) return setError(problem);
    if (needsStyle && !style) return setError("Please choose the style for your protective styling.");
    setBusy(true);
    try {
      const res = await fetch("/api/my-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "services", selection: { services: chosen, style: styled ? style : "" } }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not save your change. Please try again.");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your change. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Change or add services">
      <p className="mb-4 text-[15px] leading-relaxed text-ink/75">
        Changed your mind, or want something extra? Update your services here
        {edit.closesOn ? `, any time until the end of ${prettyDate(edit.closesOn)}` : ""}. If you decide at the studio, update it here
        first so we can record it.
      </p>

      <ul className="divide-y divide-line rounded-lg border border-line">
        {chosen.map((slug, i) => {
          const s = services.find((x) => x.slug === slug);
          // The last main service can't go while add-ons depend on it.
          const lastMain = !isAddOn(slug) && chosen.filter((x) => !isAddOn(x)).length === 1 && chosen.some((x) => isAddOn(x));
          return (
            <li key={slug} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[16px] font-semibold">{s?.name ?? slug}</span>
                  <ServiceBadges slug={slug} />
                </span>
                <span className="block text-[13px] text-ink/65">
                  {i === 0 ? "Main service · " : ""}
                  {isFirstVisitFree(slug) ? "Free on your first visit, otherwise GHS 15 at the studio" : s?.priceGuide}
                </span>
              </span>
              <button
                type="button"
                onClick={() => remove(slug)}
                disabled={chosen.length < 2 || lastMain}
                title={lastMain ? "Add-ons need a main service. Remove the add-ons first, or add another service." : undefined}
                className="shrink-0 text-[13px] font-bold text-[#a12626] hover:underline disabled:cursor-not-allowed disabled:text-ink/30 disabled:no-underline"
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>

      {chosen.length < MAX_SERVICES && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[14px] font-semibold">{chosen.length ? "Add another service" : "Choose a service"}</span>
          <select value={adding} onChange={(e) => add(e.target.value)} className={fieldClass}>
            <option value="">Choose…</option>
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {services
                  .filter((s) => s.categoryTitle === g && !chosen.includes(s.slug))
                  .map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                      {isAddOn(s.slug) ? " · Add-on" : ""} ({s.priceGuide})
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}

      {styled && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[14px] font-semibold">{needsStyle ? "Your style" : "Hair styling"}</span>
          <select value={style} onChange={(e) => {
              setSaved(false);
              setStyle(e.target.value);
            }} className={fieldClass}>
            {!needsStyle && <option value="">{NO_STYLE}</option>}
            {needsStyle && <option value="">Choose a style…</option>}
            {styles.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} ({s.price})
              </option>
            ))}
            <option value={OTHER_STYLE}>{OTHER_STYLE} (priced at the studio)</option>
          </select>
        </label>
      )}

      <div className="mt-5 rounded-lg bg-mist p-4 text-[14px] text-ink/80">
        <p className="font-semibold text-ink">{selectionName(current, services) || "No service chosen"}</p>
        <dl className="mt-2 space-y-1">
          {estimate.total !== null && (
            <div className="flex justify-between gap-3">
              <dt>Starting price{booking.discountPercent ? ` (${booking.discountPercent}% off)` : ""}</dt>
              <dd className="whitespace-nowrap">
                {booking.discountPercent > 0 && <s className="mr-2 text-ink/45">{formatGhs(estimate.total)}</s>}
                {formatGhs(estimate.discounted ?? estimate.total)}
              </dd>
            </div>
          )}
          {paid > 0 && (
            <div className="flex justify-between gap-3">
              <dt>Already paid online</dt>
              <dd className="whitespace-nowrap">{formatGhs(paid)}</dd>
            </div>
          )}
          {estimate.discounted !== null && paid > 0 && (
            <div className="flex justify-between gap-3 border-t border-line pt-1 font-semibold text-ink">
              <dt>About to pay at the studio</dt>
              <dd className="whitespace-nowrap">{formatGhs(Math.max(0, estimate.discounted - paid))}</dd>
            </div>
          )}
        </dl>
        <p className="mt-2 text-[12px] leading-snug text-ink/65">
          Prices are starting prices; the final price is confirmed at the studio. There is nothing more to pay online: any difference is
          settled at the studio. {HAIR_CHARGE_NOTE}
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md border border-[#d93333]/30 bg-[#fceeee] px-4 py-3 text-[14px] text-[#a12626]">
          {error}
        </p>
      )}
      {saved && !dirty && (
        <p role="status" className="mt-4 flex items-center gap-2 rounded-md bg-tint px-4 py-3 text-[14px] font-semibold text-forest-deep">
          <CheckIcon width={16} height={16} strokeWidth={2.4} /> Saved. The studio can see your change.
        </p>
      )}
      <button type="button" onClick={save} disabled={busy || !dirty} aria-busy={busy || undefined} className="btn-primary mt-5 w-full py-3.5">
        {busy ? "Saving…" : "Save My Services"}
      </button>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Review after the visit                                              */
/* ------------------------------------------------------------------ */

function ReviewPanel({ token, review, suggestedName, googleReviewUrl }: Props) {
  const router = useRouter();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [body, setBody] = useState(review?.body ?? "");
  const [author, setAuthor] = useState(review?.author ?? suggestedName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [editing, setEditing] = useState(!review);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!rating) return setError("Please choose 1 to 5 stars.");
    setBusy(true);
    try {
      const res = await fetch("/api/my-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "review", rating, body, author }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not send your review. Please try again.");
      setDone(true);
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your review. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <Card title={done ? "Thank you for your review!" : "Your review"}>
        <p className="text-[20px] tracking-wide text-gold" aria-label={`${rating} out of 5 stars`}>
          {"★".repeat(rating)}
          <span className="text-ink/20">{"★".repeat(5 - rating)}</span>
        </p>
        <blockquote className="mt-2 text-[15px] leading-relaxed text-ink/85">“{body}”</blockquote>
        <p className="mt-2 text-[13px] text-ink/60">
          {author} · {!done && review?.visible ? "Shown on our website" : "It shows on our website once the studio approves it."}
        </p>
        {googleReviewUrl && (
          <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-light mt-5 inline-flex border border-forest/30 px-6 py-3">
            Also Post It On Google
          </a>
        )}
        <button type="button" onClick={() => setEditing(true)} className="mt-4 block text-[14px] font-bold text-forest hover:underline">
          Edit my review
        </button>
      </Card>
    );
  }

  return (
    <Card title="How was your visit?">
      <form onSubmit={submit} className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 text-[14px] font-semibold">Your rating</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                aria-pressed={rating === n}
                aria-label={`${n} star${n === 1 ? "" : "s"}`}
                className={`text-[34px] leading-none transition-colors ${n <= rating ? "text-gold" : "text-ink/20 hover:text-gold/60"}`}
              >
                ★
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Your review</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} maxLength={1200} required placeholder="What did you love? What could we do better?" className={fieldClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Name to show</span>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={60} required className={fieldClass} />
          <span className="mt-1 block text-[12px] text-ink/60">Your review shows on our website with this name once the studio approves it.</span>
        </label>
        {error && (
          <p role="alert" className="rounded-md border border-[#d93333]/30 bg-[#fceeee] px-4 py-3 text-[14px] text-[#a12626]">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} aria-busy={busy || undefined} className="btn-primary w-full py-3.5">
          {busy ? "Sending…" : review ? "Update My Review" : "Send My Review"}
        </button>
      </form>
    </Card>
  );
}
