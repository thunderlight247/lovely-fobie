/**
 * Days the studio is closed besides the usual weekly closed days (holidays).
 * No bookings on these days: the booking steps, the checkout API and the
 * Studio Desk forms all check here, and clients get a gentle message with the
 * nearest open days instead of a plain "unavailable". Client-safe.
 *
 * Add a break here with dates as YYYY-MM-DD (from and to are both closed).
 */
export interface DayOff {
  from: string;
  to: string;
  /** Finishes "We're closed for …" */
  reason: string;
}

export const DAYS_OFF: readonly DayOff[] = [
  { from: "2026-12-25", to: "2026-12-25", reason: "Christmas Day" },
  { from: "2027-01-01", to: "2027-01-05", reason: "our New Year break" },
];

const DAY_MS = 86_400_000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function shift(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function weekday(iso: string): string {
  return WEEKDAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()];
}

/** "Friday 25 December" */
function pretty(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

/** "25 December" or "1 – 5 January" */
function range(d: DayOff): string {
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  if (d.from === d.to) return day(d.from);
  const sameMonth = d.from.slice(0, 7) === d.to.slice(0, 7);
  return `${sameMonth ? Number(d.from.slice(8)) : day(d.from)} – ${day(d.to)}`;
}

/** The holiday break covering this date, if any. */
export function dayOffOn(iso: string): DayOff | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  return DAYS_OFF.find((d) => iso >= d.from && iso <= d.to);
}

/** Open = not a holiday and not one of the weekly closed days (e.g. ["Thursday", "Sunday"]). */
function isOpen(iso: string, weeklyClosed: readonly string[]): boolean {
  return !dayOffOn(iso) && !weeklyClosed.includes(weekday(iso));
}

/**
 * The friendly message for a date that falls on a break, with the nearest open
 * days before and after it. `today` stops it suggesting a day in the past.
 */
export function dayOffMessage(iso: string, weeklyClosed: readonly string[], today: string): string | null {
  const off = dayOffOn(iso);
  if (!off) return null;
  let before = shift(off.from, -1);
  for (let i = 0; i < 7 && !isOpen(before, weeklyClosed); i++) before = shift(before, -1);
  let after = shift(off.to, 1);
  for (let i = 0; i < 14 && !isOpen(after, weeklyClosed); i++) after = shift(after, 1);
  const options = [before >= today && isOpen(before, weeklyClosed) ? pretty(before) : null, `${before >= today ? "" : "any day from "}${pretty(after)}`]
    .filter(Boolean)
    .join(" or ");
  return `We're closed for ${off.reason} (${range(off)}) so our team can rest and be with family. We'd love to see you on ${options} instead. Thank you for understanding!`;
}

/** Breaks still to come within `days`, for a heads-up on the booking steps. */
export function upcomingDaysOff(today: string, days = 45): DayOff[] {
  const until = shift(today, days);
  return DAYS_OFF.filter((d) => d.to >= today && d.from <= until);
}

/** "Christmas Day (25 December) and our New Year break (1 – 5 January)" */
export function describeDaysOff(list: readonly DayOff[]): string {
  return list.map((d) => `${d.reason} (${range(d)})`).join(" and ");
}
