import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type BookingStatus,
  type PaymentStatus,
} from "@/lib/admin-labels";

const BOOKING_TONES: Record<BookingStatus, string> = {
  new: "bg-gold/30 text-gold-ink",
  confirmed: "bg-forest text-white",
  completed: "bg-tint text-forest-deep",
  no_show: "bg-red-100 text-red-800",
  cancelled: "bg-zinc-200 text-zinc-700",
};

const PAYMENT_TONES: Record<PaymentStatus, string> = {
  pending: "bg-zinc-200 text-zinc-700",
  paid: "bg-forest text-white",
  failed: "bg-red-100 text-red-800",
  abandoned: "bg-zinc-200 text-zinc-700",
  mismatch: "bg-red-100 text-red-800",
};

const base = "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-bold tracking-wide whitespace-nowrap";

export function BookingBadge({ status }: { status: BookingStatus }) {
  return <span className={`${base} ${BOOKING_TONES[status]}`}>{BOOKING_STATUS_LABELS[status]}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`${base} ${PAYMENT_TONES[status]}`}>{PAYMENT_STATUS_LABELS[status]}</span>;
}

export function TestBadge() {
  return <span className={`${base} border border-gold bg-white text-gold-ink`}>Test</span>;
}
