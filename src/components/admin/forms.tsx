"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";

export const inputClass =
  "w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";
export const labelClass = "mb-1 block text-[13px] font-bold text-ink";

export function SubmitButton({
  children,
  pendingText = "Saving…",
  className = "",
  variant = "primary",
  name,
  value,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  variant?: "primary" | "quiet" | "danger";
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const tone =
    variant === "primary"
      ? "bg-forest text-white hover:bg-forest-deep"
      : variant === "danger"
        ? "border border-red-300 bg-white text-red-800 hover:bg-red-50"
        : "border border-line bg-white text-ink hover:border-forest hover:text-forest";
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`inline-flex min-h-11 items-center justify-center rounded-md px-4 text-[14px] font-bold transition-colors disabled:opacity-60 ${tone} ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

/** A form bound to a server action that returns FormState, with its messages. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <FormMessages state={state} />
    </form>
  );
}

export function FormMessages({ state }: { state: FormState }) {
  return (
    <div aria-live="polite">
      {state.error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-[14px] text-red-800">{state.error}</p>}
      {state.message && <p className="mt-3 rounded-md bg-tint px-3 py-2 text-[14px] text-forest-deep">{state.message}</p>}
      {state.secret && (
        <p className="mt-2 rounded-md border-2 border-dashed border-forest bg-white px-3 py-2">
          <span className="block text-[12px] font-bold uppercase tracking-wide text-ink/70">Temporary password (shown once)</span>
          <code className="select-all text-[20px] font-bold tracking-wide text-forest-deep">{state.secret}</code>
        </p>
      )}
    </div>
  );
}
