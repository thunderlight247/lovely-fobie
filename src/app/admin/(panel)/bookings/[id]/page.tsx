import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingBadge, PaymentBadge, TestBadge } from "@/components/admin/badges";
import { ContactButtons, StatusButtons, depositLine } from "@/components/admin/booking-card";
import { Empty, PageTitle, Panel } from "@/components/admin/ui";
import { BOOKING_SOURCE_LABELS, formatPesewas } from "@/lib/admin-labels";
import { formatDateTime, formatDay, whatsappLink } from "@/lib/admin-format";
import { BUSINESS } from "@/lib/site";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getBooking, paymentsForBooking } from "@/lib/server/records";
import { BookingEditForm } from "./booking-edit-form";
import { GuideSender } from "@/components/admin/guide-sender";
import { GuideLinkList } from "@/components/admin/guide-link-list";
import { listGuideGrants } from "@/lib/server/guides";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 py-2 text-[15px]">
      <dt className="text-[13px] font-bold text-ink/65">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  await requireStaff();
  const db = getDb()!;
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [booking, payments, guideLinks] = await Promise.all([getBooking(db, id), paymentsForBooking(db, id), listGuideGrants(db, id)]);
  if (!booking) notFound();
  const { created } = await searchParams;
  const updater = booking.updated_by
    ? await db.prepare("SELECT name FROM staff WHERE id = ?").bind(booking.updated_by).first<{ name: string }>()
    : null;

  const firstName = booking.client_name.split(" ")[0];
  const when = [booking.preferred_date && formatDay(booking.preferred_date), booking.preferred_time].filter(Boolean).join(" at ");
  const confirmText = `Hello ${firstName}, this is ${BUSINESS.name}. Your ${booking.service_name} appointment${
    when ? ` on ${when}` : ""
  } is confirmed. We are at Dave Junction, Ho. See you soon!`;
  const deposit = depositLine(booking);

  return (
    <>
      <Link href="/admin/bookings" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All bookings
      </Link>
      {created && <p className="mb-4 rounded-md bg-tint px-3 py-2 text-[14px] text-forest-deep">Booking added.</p>}
      <PageTitle title={booking.client_name} subtitle={booking.service_name} action={<BookingBadge status={booking.status} />} />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
        <div className="space-y-5">
          <Panel title="Next step">
            <StatusButtons id={booking.id} status={booking.status} />
            {booking.status === "completed" && <p className="text-[14px] text-ink/75">This visit is complete.</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <ContactButtons phone={booking.phone} />
              <a
                href={whatsappLink(booking.phone, confirmText)}
                target="_blank"
                rel="noreferrer"
                className="text-[14px] font-bold text-forest hover:underline"
              >
                Send confirmation on WhatsApp →
              </a>
            </div>
          </Panel>

          <Panel title="Change appointment">
            <BookingEditForm
              id={booking.id}
              preferredDate={booking.preferred_date ?? ""}
              preferredTime={booking.preferred_time ?? ""}
              staffNotes={booking.staff_notes ?? ""}
            />
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Details">
            <dl className="divide-y divide-line">
              <Row label="Phone">{booking.phone || "—"}</Row>
              {booking.email && <Row label="Email">{booking.email}</Row>}
              <Row label="Date">{formatDay(booking.preferred_date)}</Row>
              <Row label="Time">{booking.preferred_time || "—"}</Row>
              {booking.hair_type && <Row label="Hair">{[booking.hair_type, booking.hair_length].filter(Boolean).join(", ")}</Row>}
              {booking.client_notes && <Row label="Client notes">{booking.client_notes}</Row>}
              <Row label="Came from">{BOOKING_SOURCE_LABELS[booking.source] ?? booking.source}</Row>
              <Row label="Received">{formatDateTime(booking.created_at)}</Row>
              {updater && (
                <Row label="Last change">
                  {formatDateTime(booking.updated_at)} by {updater.name}
                </Row>
              )}
              {deposit && <Row label="Deposit">{deposit}</Row>}
            </dl>
          </Panel>

          <Panel title="Hair care guides">
            <p className="mb-3 text-[14px] text-ink/75">
              {booking.service_slug === "online-hair-consultation"
                ? "After the consultation, send the client a private link to all three guides."
                : "Send this client a private link to the three hair care guides."}
            </p>
            <GuideSender bookingId={booking.id} compact />
            {guideLinks.length > 0 && <GuideLinkList links={guideLinks} className="mt-4" />}
          </Panel>

          <Panel title="Payments">
            {payments.length ? (
              <ul className="divide-y divide-line text-[14px]">
                {payments.map((p) => (
                  <li key={p.reference} className="py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{formatPesewas(p.paid_pesewas ?? p.amount_pesewas)}</span>
                      <PaymentBadge status={p.status} />
                      {p.test_mode === 1 && <TestBadge />}
                    </div>
                    <p className="mt-0.5 break-all text-[12px] text-ink/60">
                      {p.reference} · {formatDateTime(p.paid_at ?? p.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No online payment for this booking.</Empty>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
