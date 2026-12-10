/**
 * Client notifications (three per booking): confirmation, a reminder an hour
 * before, and a thank-you after the visit. (Older bookings may also show a
 * day-before reminder.) Sent
 * before the appointment, by SMS (Arkesel) and email (Resend).
 *
 * Secrets (wrangler secret put …): ARKESEL_API_KEY, RESEND_API_KEY.
 * Vars (wrangler.jsonc): ARKESEL_SENDER_ID (≤ 11 characters), EMAIL_FROM, SITE_URL.
 * Without a key the message is recorded as "skipped", so the dashboard shows
 * exactly what each client received.
 */
import { intlDigits, type ContactSettings } from "@/lib/site-settings";
import { nowIso } from "./db";
import type { BookingRow } from "./records";

export type NotificationKind = "confirmation" | "reminder_day" | "reminder_hour" | "thank_you";
export type Channel = "sms" | "email";

export const NOTIFICATION_LABELS: Record<NotificationKind, string> = {
  confirmation: "Booking confirmation",
  reminder_day: "Reminder (1 day before)",
  reminder_hour: "Reminder (1 hour before)",
  thank_you: "Thank-you after the visit",
};

/** Placeholder emails used for phone-only clients (never emailed). */
export const PLACEHOLDER_EMAIL_DOMAIN = "clients.lovelyfobieghc.com";

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

export function messagingStatus() {
  return {
    sms: !!env("ARKESEL_API_KEY"),
    email: !!env("RESEND_API_KEY") && !!env("EMAIL_FROM"),
    smsSender: env("ARKESEL_SENDER_ID") || "LovelyFobie",
    emailFrom: env("EMAIL_FROM"),
  };
}

export function siteUrl(): string {
  return env("SITE_URL").replace(/\/$/, "") || "https://lovely-fobie.lovely-fobie-glam.workers.dev";
}

type SendResult = { status: "sent" | "failed" | "skipped"; detail?: string };

export async function sendSms(to: string, text: string): Promise<SendResult> {
  const key = env("ARKESEL_API_KEY");
  if (!key) return { status: "skipped", detail: "SMS is not set up yet" };
  const recipient = intlDigits(to);
  if (recipient.length < 12) return { status: "skipped", detail: "No valid phone number" };
  try {
    const res = await fetch("https://sms.arkesel.com/api/v2/sms/send", {
      method: "POST",
      headers: { "api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ sender: (env("ARKESEL_SENDER_ID") || "LovelyFobie").slice(0, 11), message: text, recipients: [recipient] }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await res.json().catch(() => ({}))) as { status?: string; message?: string };
    return res.ok && body.status === "success" ? { status: "sent" } : { status: "failed", detail: body.message ?? `HTTP ${res.status}` };
  } catch (error) {
    return { status: "failed", detail: error instanceof Error ? error.message : "SMS request failed" };
  }
}

export async function sendEmail(to: string, subject: string, text: string): Promise<SendResult> {
  const key = env("RESEND_API_KEY");
  const from = env("EMAIL_FROM");
  if (!key || !from) return { status: "skipped", detail: "Email is not set up yet" };
  if (!to || to.endsWith(`@${PLACEHOLDER_EMAIL_DOMAIN}`)) return { status: "skipped", detail: "Client gave no email" };
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1d3b2e">${text
    .split("\n")
    .map((l) => l.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>'))
    .join("<br>")}</div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return { status: "sent" };
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    return { status: "failed", detail: body.message ?? `HTTP ${res.status}` };
  } catch (error) {
    return { status: "failed", detail: error instanceof Error ? error.message : "Email request failed" };
  }
}

function prettyDate(iso: string | null): string {
  if (!iso) return "the agreed date";
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Accra" });
}

/** The words of each message. Short enough for one or two SMS. */
export function composeMessage(
  kind: NotificationKind,
  b: Pick<BookingRow, "client_name" | "service_name" | "preferred_date" | "preferred_time">,
  contact: ContactSettings,
  extra: { accessUrl?: string } = {},
): { subject: string; text: string } {
  const first = b.client_name.split(" ")[0] || "there";
  const when = `${prettyDate(b.preferred_date)}${b.preferred_time ? `, ${b.preferred_time}` : ""}`;
  const help = `Questions? WhatsApp ${contact.whatsapp}.`;
  if (kind === "confirmation") {
    return {
      subject: `Booking confirmed: ${b.service_name}`,
      text: `Hi ${first}, your ${b.service_name} with Lovely Fobie is confirmed for ${when}. Your payment is received.${
        extra.accessUrl ? `\nFill your consultation form and read your guides: ${extra.accessUrl}` : ` See you at ${contact.address}.`
      }\n${help}`,
    };
  }
  if (kind === "thank_you") {
    const review = contact.googleReviewUrl ? `\nPlease leave us a quick review: ${contact.googleReviewUrl}` : "";
    return {
      subject: `Thank you for visiting Lovely Fobie`,
      text: `Thank you for visiting Lovely Fobie, ${first}! We hope you love your ${b.service_name}. Book your next appointment: ${siteUrl()}/book${review}`,
    };
  }
  if (kind === "reminder_day") {
    return {
      subject: `Reminder: ${b.service_name} tomorrow`,
      text: `Hi ${first}, a reminder that your ${b.service_name} at Lovely Fobie is tomorrow, ${when}. Please come on time. ${help}`,
    };
  }
  return {
    subject: `See you in an hour: ${b.service_name}`,
    text: `Hi ${first}, your ${b.service_name} at Lovely Fobie starts in about an hour (${b.preferred_time ?? when}). ${help}`,
  };
}

/**
 * Sends one kind of message for a booking on every channel, once. Safe to call
 * repeatedly (the webhook and the return page may both trigger it).
 */
export async function notifyBooking(
  db: D1Database,
  booking: BookingRow,
  kind: NotificationKind,
  contact: ContactSettings,
  extra: { accessUrl?: string } = {},
): Promise<void> {
  const { subject, text } = composeMessage(kind, booking, contact, extra);
  const channels: { channel: Channel; to: string; send: () => Promise<SendResult> }[] = [
    { channel: "sms", to: booking.phone, send: () => sendSms(booking.phone, text) },
    { channel: "email", to: booking.email ?? "", send: () => sendEmail(booking.email ?? "", subject, text) },
  ];
  for (const c of channels) {
    // Claim the slot first so two concurrent calls cannot both send.
    const claim = await db
      .prepare(
        `INSERT OR IGNORE INTO notifications (booking_id, kind, channel, recipient, status, detail, created_at)
         VALUES (?, ?, ?, ?, 'skipped', 'sending', ?)`,
      )
      .bind(booking.id, kind, c.channel, c.to || null, nowIso())
      .run();
    if (!claim.meta.changes) continue;
    const result = await c.send();
    await db
      .prepare("UPDATE notifications SET status = ?, detail = ?, created_at = ? WHERE booking_id = ? AND kind = ? AND channel = ?")
      .bind(result.status, result.detail ?? null, nowIso(), booking.id, kind, c.channel)
      .run();
  }
}

export interface NotificationRow {
  kind: NotificationKind;
  channel: Channel;
  recipient: string | null;
  status: "sent" | "failed" | "skipped";
  detail: string | null;
  created_at: string;
}

export async function notificationsForBooking(db: D1Database, bookingId: number): Promise<NotificationRow[]> {
  const { results } = await db
    .prepare("SELECT kind, channel, recipient, status, detail, created_at FROM notifications WHERE booking_id = ? ORDER BY created_at")
    .bind(bookingId)
    .all<NotificationRow>();
  return results;
}

/** Appointment start (UTC = Ghana time) from "2026-12-18" + "12:00 PM"; null if the time is not a clock time. */
export function appointmentStart(date: string | null, time: string | null): Date | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const m = (time ?? "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hour = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") hour += 12;
  return new Date(`${date}T${String(hour).padStart(2, "0")}:${m[2]}:00.000Z`);
}
