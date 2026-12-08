"use client";

import { createProductAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";

export function NewProductForm() {
  return (
    <ActionForm action={createProductAction} className="space-y-4">
      <div>
        <label htmlFor="name" className={labelClass}>
          Product name
        </label>
        <input id="name" name="name" required maxLength={80} placeholder="e.g. Shea Butter Hair Cream (250 ml)" className={inputClass} />
      </div>
      <div>
        <label htmlFor="description" className={labelClass}>
          Description
        </label>
        <textarea id="description" name="description" required rows={4} maxLength={600} placeholder="What it is, what it does, and who it suits." className={inputClass} />
      </div>
      <div>
        <label htmlFor="price" className={labelClass}>
          Online price (GHS) <span className="font-normal text-ink/60">· leave empty for WhatsApp orders only</span>
        </label>
        <input id="price" name="price" inputMode="decimal" placeholder="e.g. 120" className={`${inputClass} max-w-[200px]`} />
      </div>
      <SubmitButton>Add Product</SubmitButton>
    </ActionForm>
  );
}
