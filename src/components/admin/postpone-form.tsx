"use client";

import { postponeBookingAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "./forms";
import { inputClass, labelClass } from "./styles";

export function PostponeForm({ id, today, times }: { id: number; today: string; times: readonly string[] }) {
  return (
    <ActionForm action={postponeBookingAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor={`pp-date-${id}`} className={labelClass}>
          New date
        </label>
        <input id={`pp-date-${id}`} name="date" type="date" min={today} required className={inputClass} />
      </div>
      <div>
        <label htmlFor={`pp-time-${id}`} className={labelClass}>
          New time
        </label>
        <select id={`pp-time-${id}`} name="time" className={inputClass}>
          {times.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <SubmitButton variant="quiet">Postpone</SubmitButton>
    </ActionForm>
  );
}
