"use client";

import { changePasswordAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton, inputClass, labelClass } from "./forms";

export function PasswordForm({ first = false }: { first?: boolean }) {
  return (
    <ActionForm action={changePasswordAction} className="space-y-4">
      <div>
        <label htmlFor="current" className={labelClass}>
          {first ? "Temporary password" : "Current password"}
        </label>
        <input id="current" name="current" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          New password
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
        <span className="mt-1 block text-[12px] text-ink/60">At least 10 characters. A short phrase is easy to remember.</span>
      </div>
      <div>
        <label htmlFor="confirm" className={labelClass}>
          New password again
        </label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
      </div>
      <SubmitButton className="w-full">{first ? "Save And Continue" : "Change Password"}</SubmitButton>
    </ActionForm>
  );
}
