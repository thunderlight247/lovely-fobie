"use client";

import { useState } from "react";
import { createBookingAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton, inputClass, labelClass } from "@/components/admin/forms";

export function NewBookingForm({
  services,
  times,
  today,
  defaultName = "",
  defaultPhone = "",
}: {
  defaultName?: string;
  defaultPhone?: string;
  services: { group: string; items: { slug: string; name: string }[] }[];
  times: readonly string[];
  today: string;
}) {
  const [service, setService] = useState("");
  return (
    <ActionForm action={createBookingAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="clientName" className={labelClass}>
            Client name
          </label>
          <input id="clientName" name="clientName" required maxLength={120} autoComplete="off" defaultValue={defaultName} className={inputClass} />
        </div>
        <div>
          <label htmlFor="phone" className={labelClass}>
            Phone / WhatsApp
          </label>
          <input id="phone" name="phone" type="tel" required maxLength={40} placeholder="024 000 0000" defaultValue={defaultPhone} className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor="service" className={labelClass}>
          Service
        </label>
        <select id="service" name="service" required value={service} onChange={(e) => setService(e.target.value)} className={inputClass}>
          <option value="" disabled>
            Choose a service
          </option>
          {services.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.items.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          ))}
          <option value="other">Other (type below)</option>
        </select>
      </div>
      {service === "other" && (
        <div>
          <label htmlFor="otherService" className={labelClass}>
            Other service
          </label>
          <input id="otherService" name="otherService" required maxLength={120} className={inputClass} />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="preferredDate" className={labelClass}>
            Date
          </label>
          <input id="preferredDate" name="preferredDate" type="date" min={today} defaultValue={today} className={inputClass} />
        </div>
        <div>
          <label htmlFor="preferredTime" className={labelClass}>
            Time
          </label>
          <select id="preferredTime" name="preferredTime" defaultValue={times[0]} className={inputClass}>
            {times.map((t) => (
              <option key={t}>{t}</option>
            ))}
            <option value="">Not set</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>
          Email <span className="font-normal text-ink/60">(optional)</span>
        </label>
        <input id="email" name="email" type="email" maxLength={254} className={inputClass} />
      </div>
      <div>
        <label htmlFor="clientNotes" className={labelClass}>
          Notes <span className="font-normal text-ink/60">(optional)</span>
        </label>
        <textarea id="clientNotes" name="clientNotes" rows={3} maxLength={1000} className={inputClass} />
      </div>
      <fieldset>
        <legend className={labelClass}>Status</legend>
        <div className="flex flex-wrap gap-4 text-[15px]">
          <label className="flex items-center gap-2">
            <input type="radio" name="status" value="confirmed" defaultChecked className="size-4 accent-forest" /> Confirmed
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="status" value="new" className="size-4 accent-forest" /> Still to confirm
          </label>
        </div>
      </fieldset>
      <SubmitButton className="w-full sm:w-auto">Add Booking</SubmitButton>
    </ActionForm>
  );
}
