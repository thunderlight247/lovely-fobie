/**
 * What happens when a booking payment is confirmed (by the Paystack webhook
 * or when the client returns to the site, whichever comes first; safe to run
 * twice): the booking is confirmed, a paid online consultation gets its private
 * form-and-guides link, and the client is sent a confirmation by SMS/email.
 */
import { getSecretKey } from "@/lib/paystack";
import { isPayInFull } from "@/lib/deposits";
import { getCatalog } from "./catalog";
import { nowIso } from "./db";
import { consultationToken, ensurePaidConsultationGrant } from "./guides";
import { notifyBooking, siteUrl } from "./notify";
import { getBooking } from "./records";
import { ensureManageToken, manageUrl } from "./booking-manage";
import { logActivity } from "./studio-records";

/** Returns the consultation access URL when the payment unlocked one. */
export async function afterBookingPaid(db: D1Database, reference: string): Promise<{ accessUrl?: string; manageUrl?: string }> {
  const payment = await db
    .prepare("SELECT kind, status, booking_id, item_slug FROM payments WHERE reference = ?")
    .bind(reference)
    .first<{ kind: string; status: string; booking_id: number | null; item_slug: string | null }>();
  if (!payment || payment.kind !== "deposit" || payment.status !== "paid" || !payment.booking_id) return {};

  const booking = await getBooking(db, payment.booking_id);
  if (!booking) return {};

  if (booking.status === "new") {
    await db
      .prepare("UPDATE bookings SET status = 'confirmed', updated_at = ? WHERE id = ? AND status = 'new'")
      .bind(nowIso(), booking.id)
      .run();
    await logActivity(db, null, "booking", `${booking.client_name} paid online; ${booking.service_name} confirmed automatically`, `/admin/bookings/${booking.id}`);
  }

  let accessUrl: string | undefined;
  if (payment.item_slug && isPayInFull(payment.item_slug)) {
    const token = await consultationToken(reference, getSecretKey());
    await ensurePaidConsultationGrant(db, {
      token,
      clientName: booking.client_name,
      phone: booking.phone || null,
      bookingId: booking.id,
      reference,
    });
    accessUrl = `${siteUrl()}/guides/access/${token}`;
  }

  // The private page to change services (and review later); none before migration 0011.
  const token = accessUrl ? null : await ensureManageToken(db, booking.id);
  const link = token ? manageUrl(token) : undefined;

  const { settings } = await getCatalog();
  await notifyBooking(db, { ...booking, status: "confirmed" }, "confirmation", settings.contact, { accessUrl, manageUrl: link }).catch((error) =>
    console.error("Could not send the booking confirmation.", error),
  );
  return { accessUrl, manageUrl: link };
}
