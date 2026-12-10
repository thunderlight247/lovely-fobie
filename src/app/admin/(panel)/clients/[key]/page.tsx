import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingBadge } from "@/components/admin/badges";
import { ContactButtons } from "@/components/admin/booking-card";
import { Empty, LinkButton, PageTitle, Panel } from "@/components/admin/ui";
import { formatPesewas } from "@/lib/admin-labels";
import { formatDateTime, formatDay } from "@/lib/admin-format";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { STUDIO_METHOD_LABELS, bookingsForClient, studioPaymentsForClient } from "@/lib/server/studio-records";
import { REWARD_NAME, STARS_FOR_REWARD, referralSummary } from "@/lib/server/referrals";
import { redeemReferralRewardAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/admin/forms";

export default async function ClientPage({ params }: { params: Promise<{ key: string }> }) {
  const staff = await requireStaff();
  const db = getDb()!;
  const { key } = await params;
  const bookings = await bookingsForClient(db, key);
  const stars = await referralSummary(db, key);
  // Referrers who have not booked themselves still get a record (their stars).
  if (!bookings.length && stars.stars === 0) notFound();
  const studio = await studioPaymentsForClient(db, key);
  const latest = bookings[0] ?? { client_name: stars.referrerName || "Referrer", phone: stars.referrerPhone ?? "", email: null };
  const completed = bookings.filter((b) => b.status === "completed").length;
  const noShows = bookings.filter((b) => b.status === "no_show").length;
  const paidOnline = bookings.reduce((sum, b) => sum + (b.deposit_paid ?? 0), 0);
  const paidStudio = studio.reduce((sum, p) => sum + p.amount_pesewas, 0);
  const notes = bookings.filter((b) => b.staff_notes).slice(0, 5);

  return (
    <>
      <Link href="/admin/clients" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All clients
      </Link>
      <PageTitle
        title={latest.client_name}
        subtitle={`${latest.phone}${latest.email ? ` · ${latest.email}` : ""}`}
        action={
          <LinkButton href={`/admin/bookings/new?name=${encodeURIComponent(latest.client_name)}&phone=${encodeURIComponent(latest.phone)}`}>
            + New Booking For Client
          </LinkButton>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Visits", String(completed)],
          ["Bookings", String(bookings.length)],
          ["No-shows", String(noShows)],
          ...(staff.role === "owner" ? [["Total paid", formatPesewas(paidOnline + paidStudio)]] : []),
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-white p-4 shadow-[0_2px_12px_rgb(14_85_54/0.07)]">
            <span className="block text-[12px] font-bold uppercase tracking-[0.08em] text-ink/60">{label}</span>
            <span className={`mt-1 block text-[22px] font-semibold ${label === "No-shows" && noShows ? "text-red-700" : "text-forest-deep"}`}>{value}</span>
          </div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <Panel title="Bookings" action={<ContactButtons phone={latest.phone} />}>
          <ul className="divide-y divide-line">
            {bookings.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/bookings/${b.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 hover:text-forest">
                  <span className="w-32 shrink-0 text-[13px] font-bold text-ink/70">{formatDay(b.preferred_date)}</span>
                  <span className="min-w-0 flex-1 font-semibold">{b.service_name}</span>
                  <BookingBadge status={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="space-y-5">
          <Panel title={`Referral stars · ★ ${stars.available}`}>
            <p className="text-[14px] text-ink/75">
              One star for each friend who names {latest.client_name.split(" ")[0]} when booking and completes a visit. {STARS_FOR_REWARD} stars = {REWARD_NAME}.
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-tint" aria-hidden>
              <div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(100, ((stars.available % STARS_FOR_REWARD || (stars.rewardsDue ? STARS_FOR_REWARD : 0)) / STARS_FOR_REWARD) * 100)}%` }} />
            </div>
            {stars.rewardsDue > 0 && (
              <form action={redeemReferralRewardAction} className="mt-3">
                <input type="hidden" name="key" value={key} />
                <input type="hidden" name="name" value={latest.client_name} />
                <SubmitButton>Mark {REWARD_NAME.toLowerCase()} given</SubmitButton>
              </form>
            )}
            {stars.friends.length > 0 && (
              <ul className="mt-3 space-y-1 text-[13px] text-ink/75">
                {stars.friends.map((f, i) => (
                  <li key={i}>★ {f.name}{f.date && ` · ${formatDay(f.date)}`}</li>
                ))}
              </ul>
            )}
            {stars.used > 0 && <p className="mt-2 text-[12px] text-ink/60">{stars.used} stars already used for free treatments.</p>}
          </Panel>
          <Panel title="Studio notes">
            {notes.length ? (
              <ul className="space-y-3 text-[14px]">
                {notes.map((b) => (
                  <li key={b.id}>
                    <span className="block text-[12px] font-bold text-ink/60">
                      {formatDay(b.preferred_date)} · {b.service_name}
                    </span>
                    {b.staff_notes}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No studio notes yet. Add them on a booking.</Empty>
            )}
          </Panel>
          <Panel title="Paid at the studio">
            {studio.length ? (
              <ul className="divide-y divide-line text-[14px]">
                {studio.map((p) => (
                  <li key={p.id} className="py-2">
                    <span className="font-semibold">{formatPesewas(p.amount_pesewas)}</span> · {STUDIO_METHOD_LABELS[p.method]}
                    <span className="block text-[12px] text-ink/60">
                      {formatDateTime(p.received_at)}
                      {p.note && ` · ${p.note}`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing recorded at the studio yet.</Empty>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
