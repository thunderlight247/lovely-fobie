import Link from "next/link";
import { BookingCard } from "@/components/admin/booking-card";
import { inputClass } from "@/components/admin/styles";
import { Empty, LinkButton, PageTitle, Tabs } from "@/components/admin/ui";
import { BOOKING_STATUSES, BOOKING_STATUS_LABELS, isBookingStatus, type BookingStatus } from "@/lib/admin-labels";
import { formatDay } from "@/lib/admin-format";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { bookingCounts, cleanDate, cleanText, listBookings } from "@/lib/server/records";

type Search = { status?: string; q?: string; date?: string };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff();
  const db = getDb()!;
  const params = await searchParams;
  const counts = await bookingCounts(db);
  const status: BookingStatus | "all" = isBookingStatus(params.status)
    ? params.status
    : params.status === "all"
      ? "all"
      : counts.new > 0
        ? "new"
        : "confirmed";
  const q = cleanText(params.q, 60);
  const date = cleanDate(params.date);
  const bookings = await listBookings(db, { status, q, date, limit: 200 });

  const href = (s: string) => {
    const u = new URLSearchParams({ status: s });
    if (q) u.set("q", q);
    if (date) u.set("date", date);
    return `/admin/bookings?${u}`;
  };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageTitle
        title="Bookings"
        subtitle="Requests from the website, online deposits, and bookings you add."
        action={<LinkButton href="/admin/bookings/new">+ New Booking</LinkButton>}
      />

      <Tabs
        items={[
          ...BOOKING_STATUSES.map((s) => ({ href: href(s), label: BOOKING_STATUS_LABELS[s], count: counts[s], active: status === s })),
          { href: href("all"), label: "All", count: total, active: status === "all" },
        ]}
      />

      <form className="mb-5 grid gap-2 sm:grid-cols-[1fr_180px_auto]" role="search">
        <input type="hidden" name="status" value={status} />
        <label className="sr-only" htmlFor="q">
          Search
        </label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name, phone or service" className={inputClass} />
        <label className="sr-only" htmlFor="date">
          Date
        </label>
        <input id="date" name="date" type="date" defaultValue={date} className={inputClass} />
        <button className="min-h-11 rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest hover:text-forest">
          Search
        </button>
      </form>

      {(q || date) && (
        <p className="mb-3 text-[14px] text-ink/75">
          Showing {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
          {q && ` matching “${q}”`}
          {date && ` on ${formatDay(date)}`}.{" "}
          <Link href={`/admin/bookings?status=${status}`} className="font-bold text-forest hover:underline">
            Clear
          </Link>
        </p>
      )}

      {bookings.length ? (
        <div className="grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
          {bookings.map((b) => (
            <BookingCard key={b.id} booking={b} />
          ))}
        </div>
      ) : (
        <Empty>No bookings here.</Empty>
      )}
    </>
  );
}
