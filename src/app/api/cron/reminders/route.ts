import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/catalog";
import { hexEqual, sha256Hex } from "@/lib/server/crypto";
import { getDb, todayInGhana } from "@/lib/server/db";
import { appointmentStart, notifyBooking } from "@/lib/server/notify";
import type { BookingRow } from "@/lib/server/records";
import { closeExpiredBookings } from "@/lib/server/booking-manage";

/**
 * Appointment reminders, run every 15 minutes by the Cloudflare cron trigger
 * (custom-worker.ts). Sends the reminder an hour before the appointment,
 * once (see notifyBooking). Clients get three messages in all: confirmation,
 * this reminder, and a thank-you when the visit is marked completed.
 * Protected by CRON_SECRET so it cannot be triggered from outside.
 */

const HOUR = 3_600_000;
/** The reminder goes on the run that falls an hour before (e.g. 8:00 for 9:00). Runs are 15 minutes apart. */
const REMIND_WITHIN = 62 * 60_000;


export async function POST(request: Request) {
  const secret = (process.env.CRON_SECRET ?? "").trim();
  const given = request.headers.get("x-cron-secret") ?? "";
  if (!secret || !hexEqual(await sha256Hex(given), await sha256Hex(secret))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const db = getDb();
  if (!db) return NextResponse.json({ error: "No database" }, { status: 503 });

  const today = todayInGhana();
  const until = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  const { results } = await db
    .prepare("SELECT * FROM bookings WHERE status = 'confirmed' AND phone != '' AND preferred_date BETWEEN ? AND ?")
    .bind(today, until)
    .all<BookingRow>();

  const { settings } = await getCatalog();
  const now = Date.now();
  let sent = 0;
  for (const b of results) {
    const exact = appointmentStart(b.preferred_date, b.preferred_time);
    if (!exact) continue; // e.g. bridal "Morning": no clock time to remind against
    const start = exact;
    const bookedAt = new Date(b.created_at).getTime();
    const msToStart = start.getTime() - now;

    // Skip only bookings made inside the last hour: their confirmation just told them the time.
    if (msToStart <= REMIND_WITHIN && msToStart > 0 && bookedAt < start.getTime() - REMIND_WITHIN) {
      await notifyBooking(db, b, "reminder_hour", settings.contact);
      sent++;
    }
  }
  // Website bookings whose payment never went through free their slot after 2 hours.
  const cutoff = new Date(now - 2 * HOUR).toISOString();
  const expired = await db
    .prepare(
      `UPDATE bookings SET status = 'cancelled', updated_at = ?,
         staff_notes = TRIM(COALESCE(staff_notes, '') || ' Payment not completed (cancelled automatically).')
       WHERE status = 'new' AND source = 'deposit' AND created_at < ?
         AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.booking_id = bookings.id AND p.status = 'paid')`,
    )
    .bind(new Date().toISOString(), cutoff)
    .run();
  // Heartbeat, shown in the Studio Desk, so a stopped reminder job is noticed.
  await db
    .prepare("INSERT INTO site_settings (key, value, updated_at) VALUES ('cron_heartbeat', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
    .bind(JSON.stringify({ at: new Date(now).toISOString(), reminders: sent }), new Date(now).toISOString())
    .run()
    .catch(() => undefined);
  // Bookings whose appointment day has passed close for client changes (recorded once).
  const closed = await closeExpiredBookings(db, today);
  return NextResponse.json({ checked: results.length, attempted: sent, unpaidCancelled: expired.meta.changes ?? 0, closedForChanges: closed });
}
