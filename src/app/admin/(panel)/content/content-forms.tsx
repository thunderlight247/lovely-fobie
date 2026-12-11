"use client";

import { saveSiteContentAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";
import type { ContactSettings, AnnouncementSettings } from "@/lib/site-settings";
import type { HoursRow } from "@/lib/site";

function Text({ name, label, value, hint, ...rest }: { name: string; label: string; value: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className={labelClass}>
        {label} {hint && <span className="font-normal text-ink/60">({hint})</span>}
      </label>
      <input id={`f-${name}`} name={name} defaultValue={value} className={inputClass} {...rest} />
    </div>
  );
}

export function AnnouncementForm({ v }: { v: AnnouncementSettings }) {
  return (
    <ActionForm action={saveSiteContentAction} className="space-y-4">
      <input type="hidden" name="section" value="announcement" />
      <label className="flex items-center gap-2.5 text-[15px]">
        <input type="checkbox" name="show" defaultChecked={v.show} className="size-5 accent-forest" /> Show the green bar at the top of every page
      </label>
      <Text name="text" label="Message" value={v.text} maxLength={140} placeholder="e.g. December bookings are open!" />
      <Text name="buttonLabel" label="Button text" hint="opens the booking page; leave empty for no button" value={v.buttonLabel} maxLength={30} />
      <SubmitButton>Save Announcement</SubmitButton>
    </ActionForm>
  );
}

export function ContactForm({ v }: { v: ContactSettings }) {
  return (
    <ActionForm action={saveSiteContentAction} className="space-y-4">
      <input type="hidden" name="section" value="contact" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text name="phoneDisplay" label="Main phone" value={v.phoneDisplay} required maxLength={30} />
        <Text name="phone2Display" label="Second phone" hint="optional" value={v.phone2Display} maxLength={30} />
      </div>
      <Text name="whatsapp" label="WhatsApp number for bookings" hint="every booking and WhatsApp button goes here" value={v.whatsapp} required maxLength={30} />
      <Text name="address" label="Studio address" value={v.address} required maxLength={160} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text name="momoNumber" label="Mobile Money number" value={v.momoNumber} maxLength={30} />
        <Text name="momoName" label="Mobile Money name" value={v.momoName} maxLength={80} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Text name="instagram" label="Instagram" hint="handle" value={v.instagram} maxLength={60} />
        <Text name="facebook" label="Facebook" hint="page name" value={v.facebook} maxLength={60} />
        <Text name="tiktok" label="TikTok" hint="handle" value={v.tiktok} maxLength={60} />
      </div>
      <Text name="googleReviewUrl" label="Google review link" value={v.googleReviewUrl} maxLength={300} type="url" />
      <Text name="googleProfileUrl" label="Google profile link (where all reviews can be read)" value={v.googleProfileUrl} maxLength={300} type="url" />
      <SubmitButton>Save Contact Details</SubmitButton>
    </ActionForm>
  );
}

export function HoursForm({ hours }: { hours: HoursRow[] }) {
  return (
    <ActionForm action={saveSiteContentAction} className="space-y-3">
      <input type="hidden" name="section" value="hours" />
      {hours.map((h) => (
        <div key={h.day} className="grid grid-cols-[96px_1fr_auto] items-center gap-3">
          <span className="text-[14px] font-bold">{h.day}</span>
          <input
            name={`hours:${h.day}`}
            aria-label={`${h.day} hours`}
            defaultValue={h.closed ? "9:00 AM – 8:00 PM" : h.hours}
            maxLength={40}
            className={`${inputClass} py-2`}
          />
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" name={`closed:${h.day}`} defaultChecked={h.closed} className="size-4 accent-forest" /> Closed
          </label>
        </div>
      ))}
      <p className="text-[12px] text-ink/60">The booking steps block studio appointments on closed days.</p>
      <SubmitButton>Save Opening Hours</SubmitButton>
    </ActionForm>
  );
}

export function PoliciesForm({ policies }: { policies: string[] }) {
  return (
    <ActionForm action={saveSiteContentAction} className="space-y-3">
      <input type="hidden" name="section" value="policies" />
      <label htmlFor="policies" className={labelClass}>
        One policy per line
      </label>
      <textarea id="policies" name="policies" rows={7} defaultValue={policies.join("\n")} className={inputClass} />
      <SubmitButton>Save Policies</SubmitButton>
    </ActionForm>
  );
}

export function GuidesTextForm({ guides }: { guides: { slug: string; title: string; blurb: string; inside: readonly string[] }[] }) {
  return (
    <ActionForm action={saveSiteContentAction} className="space-y-6">
      <input type="hidden" name="section" value="guides" />
      {guides.map((g) => (
        <fieldset key={g.slug} className="space-y-3 border-t border-line pt-4 first:border-0 first:pt-0">
          <Text name={`title:${g.slug}`} label="Title" value={g.title} maxLength={80} />
          <div>
            <label htmlFor={`f-blurb:${g.slug}`} className={labelClass}>
              Description
            </label>
            <textarea id={`f-blurb:${g.slug}`} name={`blurb:${g.slug}`} rows={3} maxLength={400} defaultValue={g.blurb} className={inputClass} />
          </div>
          <div>
            <label htmlFor={`f-inside:${g.slug}`} className={labelClass}>
              What&apos;s inside <span className="font-normal text-ink/60">(one per line)</span>
            </label>
            <textarea id={`f-inside:${g.slug}`} name={`inside:${g.slug}`} rows={3} defaultValue={g.inside.join("\n")} className={inputClass} />
          </div>
        </fieldset>
      ))}
      <SubmitButton>Save Guide Descriptions</SubmitButton>
    </ActionForm>
  );
}
