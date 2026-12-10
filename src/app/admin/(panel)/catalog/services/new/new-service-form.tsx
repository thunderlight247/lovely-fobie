"use client";

import { createServiceAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";

export function NewServiceForm({ categories, defaultCategory }: { categories: { id: string; title: string }[]; defaultCategory?: string }) {
  return (
    <ActionForm action={createServiceAction} className="space-y-4">
      <div>
        <label htmlFor="category" className={labelClass}>
          Category
        </label>
        <select id="category" name="category" required defaultValue={defaultCategory ?? ""} className={inputClass}>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="name" className={labelClass}>
          Service name
        </label>
        <input id="name" name="name" required maxLength={80} placeholder="e.g. Silk Press" className={inputClass} />
      </div>
      <div>
        <label htmlFor="shortNote" className={labelClass}>
          One-line summary
        </label>
        <input id="shortNote" name="shortNote" required maxLength={160} placeholder="e.g. Sleek, bouncy straightening without relaxer." className={inputClass} />
      </div>
      <div>
        <label htmlFor="priceGuide" className={labelClass}>
          Price shown <span className="font-normal text-ink/60">(clients pay 50% of the first amount when booking)</span>
        </label>
        <input id="priceGuide" name="priceGuide" required maxLength={120} placeholder="e.g. From GHS 200" className={inputClass} />
      </div>
      <SubmitButton>Add Service</SubmitButton>
    </ActionForm>
  );
}
