"use client";

import { useActionState } from "react";
import { resendCodeAction, verifyCodeAction, type FormState } from "@/app/admin/actions";
import { ActionForm, FormMessages, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";

export function VerifyForm() {
  const [resent, resend] = useActionState<FormState, FormData>(async () => resendCodeAction(), {});
  return (
    <div className="space-y-5">
      <ActionForm action={verifyCodeAction} className="space-y-4">
        <div>
          <label htmlFor="code" className={labelClass}>
            6-digit code
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            autoFocus
            className={`lf-big ${inputClass} text-center text-[24px] tracking-[0.4em]`}
          />
        </div>
        <SubmitButton pendingText="Checking…" className="w-full">
          Sign In
        </SubmitButton>
      </ActionForm>
      <form action={resend} className="text-center">
        <SubmitButton variant="quiet" pendingText="Sending…" className="min-h-10 px-3 text-[13px]">
          Send a new code
        </SubmitButton>
        <FormMessages state={resent} />
      </form>
    </div>
  );
}
