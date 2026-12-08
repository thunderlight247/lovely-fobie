"use client";

import { recordStudioPaymentAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "./forms";
import { inputClass, labelClass } from "./styles";

const METHODS = [
  ["cash", "Cash"],
  ["momo", "Mobile Money"],
  ["card", "Card"],
  ["other", "Other"],
] as const;

/** Records money received in person, for a booking or a walk-in client. */
export function StudioPaymentForm({ bookingId, today }: { bookingId?: number; today: string }) {
  return (
    <ActionForm action={recordStudioPaymentAction} className="space-y-3">
      {bookingId ? (
        <input type="hidden" name="bookingId" value={bookingId} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="sp-name" className={labelClass}>
              Client name
            </label>
            <input id="sp-name" name="clientName" required maxLength={120} className={inputClass} />
          </div>
          <div>
            <label htmlFor="sp-phone" className={labelClass}>
              Phone <span className="font-normal text-ink/60">(optional)</span>
            </label>
            <input id="sp-phone" name="phone" type="tel" maxLength={40} className={inputClass} />
          </div>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[130px_1fr_150px]">
        <div>
          <label htmlFor={`sp-amount-${bookingId ?? "x"}`} className={labelClass}>
            Amount (GHS)
          </label>
          <input id={`sp-amount-${bookingId ?? "x"}`} name="amount" inputMode="decimal" required placeholder="e.g. 150" className={inputClass} />
        </div>
        <fieldset>
          <legend className={labelClass}>Paid by</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 text-[14px]">
            {METHODS.map(([value, label], i) => (
              <label key={value} className="flex items-center gap-1.5">
                <input type="radio" name="method" value={value} defaultChecked={i === 0} className="size-4 accent-forest" /> {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={`sp-date-${bookingId ?? "x"}`} className={labelClass}>
            Date
          </label>
          <input id={`sp-date-${bookingId ?? "x"}`} name="date" type="date" max={today} defaultValue={today} className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor={`sp-note-${bookingId ?? "x"}`} className={labelClass}>
          Note <span className="font-normal text-ink/60">(optional, e.g. balance after deposit, products bought)</span>
        </label>
        <input id={`sp-note-${bookingId ?? "x"}`} name="note" maxLength={300} className={inputClass} />
      </div>
      <SubmitButton>Record Payment</SubmitButton>
    </ActionForm>
  );
}
