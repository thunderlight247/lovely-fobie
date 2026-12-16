"use client";

import Link from "next/link";
import { signInAction } from "../actions";
import { ActionForm, SubmitButton, inputClass, labelClass } from "@/components/admin/forms";

export function LoginForm() {
  return (
    <ActionForm action={signInAction} className="space-y-4">
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <SubmitButton pendingText="Signing in…" className="w-full">
        Sign In
      </SubmitButton>
      <p className="text-center text-[13px]">
        <Link href="/admin/login/forgot" className="font-semibold text-forest hover:underline">
          Forgot password?
        </Link>
      </p>
    </ActionForm>
  );
}
