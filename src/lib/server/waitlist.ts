/**
 * Waiting list: clients not sure of a day or time leave their details; when a
 * booking is cancelled or marked no-show, waiting clients for that service
 * area get an SMS with a link to book the free slot (first come, first served).
 */
import { nowIso } from "./db";
import { sendSms, siteUrl } from "./notify";

export interface WaitlistRow {
  id: number;
  client_name: string;
  phone: string;
  service_slug: string | null;
  service_name: string;
  preferred_days: string | null;
  preferred_time: string | null;
  notes: string | null;
  status: "waiting" | "notified" | "booked" | "removed";
  notified_at: string | null;
  notify_detail: string | null;
  created_at: string;
}

export const WAITLIST_STATUS_LABELS: Record<WaitlistRow["status"], string> = {
  waiting: "Waiting",
  notified: "Told about a slot",
  booked: "Booked",
  removed: "Removed",
};

/** How many waiting clients are told about each freed slot (keeps SMS costs down). */
const NOTIFY_PER_SLOT = 5;

export async function listWaitlist(db: D1Database, status?: string): Promise<WaitlistRow[]> {
  const stmt = status
    ? db.prepare("SELECT * FROM waitlist WHERE status = ? ORDER BY created_at").bind(status)
    : db.prepare("SELECT * FROM waitlist ORDER BY CASE status WHEN 'waiting' THEN 0 WHEN 'notified' THEN 1 ELSE 2 END, created_at DESC LIMIT 300");
  return (await stmt.all<WaitlistRow>()).results;
}

function prettyDate(iso: string | null): string {
  if (!iso) return "soon";
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Accra" });
}

/**
 * Tells waiting clients about a slot that just opened. Prefers people waiting
 * for the same service, then the same service area. Returns how many were told.
 */
export async function notifyWaitlistOfSlot(
  db: D1Database,
  slot: { serviceSlug: string | null; serviceName: string; category: string | null; date: string | null; time: string | null },
  categoryOf: (serviceSlug: string | null) => string | null,
): Promise<number> {
  if (slot.date && slot.date < new Date().toISOString().slice(0, 10)) return 0; // the slot has already passed
  const waiting = await listWaitlist(db, "waiting");
  const sameService = waiting.filter((w) => slot.serviceSlug && w.service_slug === slot.serviceSlug);
  const sameArea = waiting.filter((w) => !sameService.includes(w) && slot.category && categoryOf(w.service_slug) === slot.category);
  const chosen = [...sameService, ...sameArea].slice(0, NOTIFY_PER_SLOT);
  const when = `${prettyDate(slot.date)}${slot.time ? ` at ${slot.time}` : ""}`;
  for (const w of chosen) {
    const first = w.client_name.split(" ")[0];
    const result = await sendSms(
      w.phone,
      `Hi ${first}, a ${slot.serviceName} slot has just opened at Lovely Fobie on ${when}. Book it now (first come, first served): ${siteUrl()}/book`,
    );
    await db
      .prepare("UPDATE waitlist SET status = 'notified', notified_at = ?, notify_detail = ? WHERE id = ?")
      .bind(nowIso(), `${slot.serviceName}, ${when}${result.status === "sent" ? "" : ` (SMS ${result.status}${result.detail ? `: ${result.detail}` : ""})`}`, w.id)
      .run();
  }
  return chosen.length;
}
