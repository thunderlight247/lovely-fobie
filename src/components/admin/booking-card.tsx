import Link from "next/link";
import { setBookingStatusAction } from "@/app/admin/actions";
import { BOOKING_SOURCE_LABELS, formatPesewas, type BookingStatus } from "@/lib/admin-labels";
import { formatDay, timeAgo, whatsappLink } from "@/lib/admin-format";
import type { BookingRow } from "@/lib/server/records";
import { PhoneIcon, WhatsAppIcon } from "@/components/ui/icons";
import { BookingBadge } from "./badges";
import { SubmitButton } from "./forms";

/** The next steps that make sense from each status. */
export const NEXT_STEPS: Record<BookingStatus, { status: BookingStatus; label: string; variant?: "primary" | "quiet" | "danger" }[]> = {
  new: [
    { status: "confirmed", label: "Confirm" },
    { status: "cancelled", label: "Decline", variant: "quiet" },
  ],
  confirmed: [
    { status: "completed", label: "Completed" },
    { status: "no_show", label: "No-show", variant: "quiet" },
    { status: "cancelled", label: "Cancel", variant: "quiet" },
  ],
  completed: [],
  no_show: [{ status: "confirmed", label: "Rebook", variant: "quiet" }],
  cancelled: [{ status: "confirmed", label: "Restore", variant: "quiet" }],
};

export function StatusButtons({ id, status }: { id: number; status: BookingStatus }) {
  const steps = NEXT_STEPS[status];
  if (!steps.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {steps.map((step) => (
        <form key={step.status} action={setBookingStatusAction}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value={step.status} />
          <SubmitButton variant={step.variant ?? "primary"} pendingText="…" className="min-h-10 px-3.5">
            {step.label}
          </SubmitButton>
        </form>
      ))}
    </div>
  );
}

export function ContactButtons({ phone, text }: { phone: string; text?: string }) {
  if (!phone) return null;
  return (
    <div className="flex gap-2">
      <a
        href={`tel:${phone.replace(/[^\d+]/g, "")}`}
        aria-label={`Call ${phone}`}
        className="grid size-10 place-items-center rounded-full border border-line bg-white text-forest hover:border-forest"
      >
        <PhoneIcon className="size-[18px]" />
      </a>
      <a
        href={whatsappLink(phone, text)}
        target="_blank"
        rel="noreferrer"
        aria-label={`WhatsApp ${phone}`}
        className="grid size-10 place-items-center rounded-full bg-[#25d366] text-white hover:brightness-95"
      >
        <WhatsAppIcon className="size-[18px]" />
      </a>
    </div>
  );
}

export function depositLine(b: BookingRow): string | null {
  if (b.deposit_paid) return `Deposit paid ${formatPesewas(b.deposit_paid)}`;
  if (b.source === "deposit") return "Deposit not completed";
  return null;
}

export function BookingCard({ booking: b, showQuickActions = true }: { booking: BookingRow; showQuickActions?: boolean }) {
  const deposit = depositLine(b);
  return (
    <article className="rounded-xl border border-line bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/bookings/${b.id}`} className="text-[17px] font-bold text-ink hover:text-forest hover:underline">
              {b.client_name}
            </Link>
            <BookingBadge status={b.status} />
          </div>
          <p className="mt-0.5 text-[15px] text-forest-deep">{b.service_name}</p>
          <p className="mt-1 text-[14px] text-ink/75">
            {formatDay(b.preferred_date)}
            {b.preferred_time && ` · ${b.preferred_time}`}
          </p>
          <p className="mt-1 text-[12px] text-ink/55">
            {BOOKING_SOURCE_LABELS[b.source] ?? b.source} · {timeAgo(b.created_at)}
            {deposit && (
              <span className={`ml-2 font-bold ${b.deposit_paid ? "text-forest" : "text-red-700"}`}>{deposit}</span>
            )}
          </p>
        </div>
        <ContactButtons phone={b.phone} />
      </div>
      {showQuickActions && NEXT_STEPS[b.status].length > 0 && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
          <StatusButtons id={b.id} status={b.status} />
          <Link href={`/admin/bookings/${b.id}`} className="text-[13px] font-bold text-forest hover:underline">
            Details
          </Link>
        </div>
      )}
    </article>
  );
}
