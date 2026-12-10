"use client";

import { saveServiceAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";

export interface ServiceFormValues {
  slug: string;
  name: string;
  shortNote: string;
  description: string;
  duration: string;
  priceGuide: string;
  depositAmount: number;
  basePrice?: number;
  payInFull: boolean;
  benefits: readonly string[];
  steps: readonly string[];
  suitableFor: string;
  visible: boolean;
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label} {hint && <span className="font-normal text-ink/60">({hint})</span>}
      </label>
      {children}
    </div>
  );
}

export function ServiceForm({ v }: { v: ServiceFormValues }) {
  return (
    <ActionForm action={saveServiceAction} className="space-y-4">
      <input type="hidden" name="slug" value={v.slug} />
      <input type="hidden" name="full" value="1" />
      <Field id="name" label="Service name">
        <input id="name" name="name" required maxLength={80} defaultValue={v.name} className={inputClass} />
      </Field>
      <Field id="shortNote" label="One-line summary" hint="shown on cards and in booking">
        <input id="shortNote" name="shortNote" required maxLength={160} defaultValue={v.shortNote} className={inputClass} />
      </Field>
      <Field id="description" label="Description">
        <textarea id="description" name="description" required rows={5} maxLength={1500} defaultValue={v.description} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_140px]">
        <Field id="priceGuide" label="Price shown">
          <input id="priceGuide" name="priceGuide" required maxLength={120} defaultValue={v.priceGuide} placeholder="e.g. GHS 150" className={inputClass} />
        </Field>
        <Field id="duration" label="Duration" hint="optional">
          <input id="duration" name="duration" maxLength={60} defaultValue={v.duration} placeholder="e.g. 90 mins" className={inputClass} />
        </Field>
        <Field id="basePrice" label="Price for deposit" hint="optional">
          <input id="basePrice" name="basePrice" inputMode="decimal" defaultValue={v.basePrice ?? ""} placeholder="from price text" className={inputClass} />
        </Field>
      </div>
      <p className="-mt-2 rounded-md bg-mist px-3 py-2 text-[13px] text-ink/75">
        Clients pay <b>GHS {v.depositAmount}</b> when booking online ({v.payInFull ? "the full price" : "50% of the price"}). It is worked out from the
        first GHS amount in “Price shown”, or from “Price for deposit” if you fill it in.
      </p>
      <Field id="benefits" label="What's included" hint="one per line">
        <textarea id="benefits" name="benefits" rows={4} defaultValue={v.benefits.join("\n")} className={inputClass} />
      </Field>
      <Field id="steps" label="What happens in the session" hint="one step per line">
        <textarea id="steps" name="steps" rows={4} defaultValue={v.steps.join("\n")} className={inputClass} />
      </Field>
      <Field id="suitableFor" label="Who it suits" hint="optional">
        <input id="suitableFor" name="suitableFor" maxLength={300} defaultValue={v.suitableFor} className={inputClass} />
      </Field>
      <label className="flex items-center gap-2.5 text-[15px]">
        <input type="checkbox" name="visible" defaultChecked={v.visible} className="size-5 accent-forest" /> Show on the website and in booking
      </label>
      <SubmitButton>Save Service</SubmitButton>
    </ActionForm>
  );
}
