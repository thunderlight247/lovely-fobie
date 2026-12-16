"use client";

import { forgotPasswordAction } from "../../actions";
import { ActionForm, SubmitButton, inputClass, labelClass } from "@/components/admin/forms";

export function ForgotForm() {
  return (
    <ActionForm action={forgotPasswordAction} className="space-y-4">
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required autoFocus className={inputClass} />
      </div>
      <SubmitButton pendingText="Sending…" className="w-full">
        Email Me A Reset Link
      </SubmitButton>
    </ActionForm>
  );
}
