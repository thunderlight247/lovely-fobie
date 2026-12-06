"use client";

import { updateBookingAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton, inputClass, labelClass } from "@/components/admin/forms";
import { BOOKING_TIMES } from "@/lib/site";

export function BookingEditForm({
  id,
  preferredDate,
  preferredTime,
  staffNotes,
}: {
  id: number;
  preferredDate: string;
  preferredTime: string;
  staffNotes: string;
}) {
  const standard: readonly string[] = BOOKING_TIMES;
  const times = preferredTime && !standard.includes(preferredTime) ? [preferredTime, ...standard] : standard;
  return (
    <ActionForm action={updateBookingAction} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="preferredDate" className={labelClass}>
            Appointment date
          </label>
          <input id="preferredDate" name="preferredDate" type="date" defaultValue={preferredDate} className={inputClass} />
        </div>
        <div>
          <label htmlFor="preferredTime" className={labelClass}>
            Time
          </label>
          <select id="preferredTime" name="preferredTime" defaultValue={preferredTime} className={inputClass}>
            <option value="">Not set</option>
            {times.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="staffNotes" className={labelClass}>
          Studio notes <span className="font-normal text-ink/60">(only staff see these)</span>
        </label>
        <textarea id="staffNotes" name="staffNotes" rows={3} defaultValue={staffNotes} maxLength={2000} className={inputClass} />
      </div>
      <SubmitButton>Save Changes</SubmitButton>
    </ActionForm>
  );
}
