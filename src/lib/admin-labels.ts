/** Labels shared by the dashboard UI (safe for client components). */

export const BOOKING_STATUSES = ["new", "confirmed", "completed", "no_show", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  new: "New request",
  confirmed: "Confirmed",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
};

export const BOOKING_SOURCE_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp form",
  deposit: "Online deposit",
  staff: "Added by staff",
};

export const PAYMENT_STATUSES = ["pending", "paid", "failed", "abandoned", "mismatch"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Not completed",
  paid: "Paid",
  failed: "Failed",
  abandoned: "Abandoned",
  mismatch: "Check amount",
};

export function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === "string" && (BOOKING_STATUSES as readonly string[]).includes(value);
}

export function formatPesewas(pesewas: number | null | undefined): string {
  if (pesewas === null || pesewas === undefined) return "—";
  return `GHS ${(pesewas / 100).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
