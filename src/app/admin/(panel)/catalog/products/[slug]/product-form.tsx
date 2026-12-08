"use client";

import { saveProductAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";

export function ProductForm({
  slug,
  name,
  description,
  price,
  inStock,
  featured,
  visible,
}: {
  slug: string;
  name: string;
  description: string;
  price?: number;
  inStock: boolean;
  featured: boolean;
  visible: boolean;
}) {
  return (
    <ActionForm action={saveProductAction} className="space-y-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="full" value="1" />
      <div>
        <label htmlFor="name" className={labelClass}>
          Product name
        </label>
        <input id="name" name="name" required maxLength={80} defaultValue={name} className={inputClass} />
      </div>
      <div>
        <label htmlFor="description" className={labelClass}>
          Description <span className="font-normal text-ink/60">(what it is and who it suits)</span>
        </label>
        <textarea id="description" name="description" rows={4} maxLength={600} defaultValue={description} className={inputClass} />
      </div>
      <div>
        <label htmlFor="price" className={labelClass}>
          Online price (GHS) <span className="font-normal text-ink/60">· leave empty for WhatsApp orders only</span>
        </label>
        <input id="price" name="price" inputMode="decimal" placeholder="e.g. 120" defaultValue={price === undefined ? "" : price.toFixed(2)} className={`${inputClass} max-w-[200px]`} />
      </div>
      <fieldset className="space-y-2.5 text-[15px]">
        <label className="flex items-center gap-2.5">
          <input type="checkbox" name="inStock" defaultChecked={inStock} className="size-5 accent-forest" /> In stock
        </label>
        <label className="flex items-center gap-2.5">
          <input type="checkbox" name="featured" defaultChecked={featured} className="size-5 accent-forest" /> Best seller{" "}
          <span className="text-[13px] text-ink/60">(shown in the home page Best Sellers band)</span>
        </label>
        <label className="flex items-center gap-2.5">
          <input type="checkbox" name="visible" defaultChecked={visible} className="size-5 accent-forest" /> Show on the website
        </label>
      </fieldset>
      <SubmitButton>Save Product</SubmitButton>
    </ActionForm>
  );
}
