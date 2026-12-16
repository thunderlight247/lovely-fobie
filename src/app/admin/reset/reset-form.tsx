"use client";

import { resetPasswordAction } from "../actions";
import { ActionForm, SubmitButton, inputClass, labelClass } from "@/components/admin/forms";

export function ResetForm({ token }: { token: string }) {
  return (
    <ActionForm action={resetPasswordAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className={labelClass}>
          New password
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required autoFocus className={inputClass} />
        <span className="mt-1 block text-[12px] text-ink/60">At least 10 characters. A short phrase is easy to remember.</span>
      </div>
      <div>
        <label htmlFor="confirm" className={labelClass}>
          New password again
        </label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
      </div>
      <SubmitButton pendingText="Saving…" className="w-full">
        Save New Password
      </SubmitButton>
    </ActionForm>
  );
}
