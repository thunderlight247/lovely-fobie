import Link from "next/link";
import { BookingCard } from "@/components/admin/booking-card";
import { PaymentBadge, TestBadge } from "@/components/admin/badges";
import { Empty, LinkButton, PageTitle, Panel } from "@/components/admin/ui";
import { formatPesewas } from "@/lib/admin-labels";
import { addDays, formatDateTime, formatDay } from "@/lib/admin-format";
import { requireStaff } from "@/lib/server/auth";
import { getDb, todayInGhana } from "@/lib/server/db";
import { listBookings, listPayments, paidTotalSince, type BookingRow, type PaymentRow } from "@/lib/server/records";
import { studioTotalSince } from "@/lib/server/studio-records";
import { thankYouPending } from "@/lib/server/notify";
import { sendThankYouAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";

function Stat({ label, value, href, note }: { label: string; value: string | number; href?: string; note?: string }) {
  const money = typeof value === "string";
  const body = (
    <>
      <span className="block text-[12px] font-bold uppercase tracking-[0.08em] text-ink/60">{label}</span>
      <span
        className={`mt-1 block whitespace-nowrap font-semibold leading-none text-forest-deep ${money ? "text-[19px] sm:text-[24px]" : "text-[28px]"}`}
      >
        {value}
      </span>
      {note && <span className="mt-1 block text-[12px] text-ink/60">{note}</span>}
    </>
  );
  const cls = "block rounded-xl bg-white p-4 shadow-[0_2px_12px_rgb(14_85_54/0.07)]";
  return href ? (
    <Link href={href} className={`${cls} transition-shadow hover:shadow-[0_4px_18px_rgb(14_85_54/0.16)]`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff();
  const db = getDb()!;
  const { denied } = await searchParams;
  const today = todayInGhana();
  const weekEnd = addDays(today, 7);
  const monthStart = `${today.slice(0, 7)}-01T00:00:00.000Z`;

  const [newRequests, todays, upcomingRows, unfulfilled, month, recentPayments] = await Promise.all([
    listBookings(db, { status: "new", limit: 6 }),
    listBookings(db, { status: "confirmed", date: today }),
    db
      .prepare(
        `SELECT b.*, (SELECT SUM(p.paid_pesewas) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid') AS deposit_paid
         FROM bookings b WHERE b.status = 'confirmed' AND b.preferred_date > ? AND b.preferred_date <= ?
         ORDER BY b.preferred_date, b.preferred_time LIMIT 20`,
      )
      .bind(today, weekEnd)
      .all<BookingRow>(),
    db
      .prepare("SELECT * FROM payments WHERE kind = 'product' AND status = 'paid' AND fulfilled = 0 ORDER BY paid_at")
      .all<PaymentRow>(),
    staff.role === "owner"
      ? Promise.all([paidTotalSince(db, monthStart), studioTotalSince(db, monthStart)]).then(([a, b]) => ({ total: a.total + b.total, count: a.count + b.count }))
      : null,
    staff.role === "owner" ? listPayments(db, { limit: 5 }) : null,
  ]);
  const newCount = await db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'new'").first<{ n: number }>();
  const upcoming = upcomingRows.results;
  const thanks = await thankYouPending(db);

  return (
    <>
      <PageTitle
        title={`Hello, ${staff.name.split(" ")[0]}`}
        subtitle={formatDay(today)}
        action={<LinkButton href="/admin/bookings/new">+ New Booking</LinkButton>}
      />
      {denied && (
        <p className="mb-4 rounded-md bg-gold/25 px-3 py-2 text-[14px] text-gold-ink">That page is only for the owner.</p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
        <Stat label="Need a reply" value={newCount?.n ?? 0} href="/admin/bookings?status=new" />
        <Stat label="Today" value={todays.length} href={`/admin/bookings?status=confirmed&date=${today}`} note="confirmed" />
        <Stat label="Next 7 days" value={upcoming.length} href="/admin/bookings?status=confirmed" note="confirmed" />
        {month ? (
          <Stat label="Paid this month" value={formatPesewas(month.total)} href="/admin/payments?status=paid" note={`${month.count} payments`} />
        ) : (
          <Stat label="To hand over" value={unfulfilled.results.length} href="/admin/payments?kind=product" note="paid products" />
        )}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel
          title="Needs a reply"
          action={
            (newCount?.n ?? 0) > newRequests.length && (
              <Link href="/admin/bookings?status=new" className="text-[13px] font-bold text-forest hover:underline">
                See all {newCount?.n}
              </Link>
            )
          }
        >
          {newRequests.length ? (
            <div className="space-y-3">
              {newRequests.map((b) => (
                <BookingCard key={b.id} booking={b} />
              ))}
            </div>
          ) : (
            <Empty>No new requests. Nice work.</Empty>
          )}
        </Panel>

        <div className="space-y-5">
          {thanks.length > 0 && (
            <Panel title="Thank-you messages to approve">
              <p className="mb-2 text-[13px] text-ink/70">Completed visits. Each thank-you (book-again and Google review links) is sent only when you approve it.</p>
              <ul className="divide-y divide-line">
                {thanks.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <Link href={`/admin/bookings/${b.id}`} className="min-w-0 flex-1 hover:text-forest">
                      <span className="block font-semibold">{b.client_name}</span>
                      <span className="block truncate text-[13px] text-ink/70">
                        {b.service_name} · {formatDay(b.preferred_date)}
                      </span>
                    </Link>
                    <ActionForm action={sendThankYouAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <SubmitButton pendingText="Sending…" className="min-h-10 px-3.5">Approve &amp; Send</SubmitButton>
                    </ActionForm>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Today's appointments">
            {todays.length ? (
              <div className="space-y-3">
                {todays.map((b) => (
                  <BookingCard key={b.id} booking={b} />
                ))}
              </div>
            ) : (
              <Empty>No confirmed appointments today.</Empty>
            )}
          </Panel>

          <Panel title="Coming up this week">
            {upcoming.length ? (
              <ul className="divide-y divide-line">
                {upcoming.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/bookings/${b.id}`} className="flex items-baseline gap-3 py-2.5 hover:text-forest">
                      <span className="w-28 shrink-0 text-[13px] font-bold text-ink/70">
                        {formatDay(b.preferred_date).replace(/ \d{4}$/, "")}
                        {b.preferred_time && <span className="block font-normal">{b.preferred_time}</span>}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{b.client_name}</span>
                        <span className="block truncate text-[13px] text-ink/70">{b.service_name}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing confirmed for the next 7 days yet.</Empty>
            )}
          </Panel>

          {unfulfilled.results.length > 0 && (
            <Panel title="Paid products to hand over">
              <ul className="divide-y divide-line text-[14px]">
                {unfulfilled.results.map((p) => (
                  <li key={p.reference} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="block font-semibold">
                        {p.quantity} × {p.item_name}
                      </span>
                      <span className="text-ink/70">{p.customer_name || p.email}</span>
                    </span>
                    <Link href="/admin/payments?kind=product" className="text-[13px] font-bold text-forest hover:underline">
                      Open
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {recentPayments && (
            <Panel
              title="Recent payments"
              action={
                <Link href="/admin/payments" className="text-[13px] font-bold text-forest hover:underline">
                  All payments
                </Link>
              }
            >
              {recentPayments.length ? (
                <ul className="divide-y divide-line text-[14px]">
                  {recentPayments.map((p) => (
                    <li key={p.reference} className="flex items-center justify-between gap-3 py-2.5">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{p.item_name}</span>
                        <span className="text-[12px] text-ink/60">{formatDateTime(p.paid_at ?? p.created_at)}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {p.test_mode === 1 && <TestBadge />}
                        <span className="font-semibold">{formatPesewas(p.paid_pesewas ?? p.amount_pesewas)}</span>
                        <PaymentBadge status={p.status} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No payments yet.</Empty>
              )}
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
