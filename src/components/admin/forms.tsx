"use client";

import { createContext, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";
export { inputClass, labelClass } from "./styles";


/** The latest result of the surrounding ActionForm (drives success/error states). */
const FormResult = createContext<FormState | null>(null);

function useResultFlash(): "success" | "error" | undefined {
  const state = useContext(FormResult);
  const first = useRef(state);
  const [flash, setFlash] = useState<"success" | "error" | undefined>();
  useEffect(() => {
    if (!state || state === first.current || state.next) return;
    const kind = state.error ? "error" : state.message || state.secret ? "success" : undefined;
    if (!kind) return;
    setFlash(kind);
    const t = setTimeout(() => setFlash(undefined), 2200);
    return () => clearTimeout(t);
  }, [state]);
  return flash;
}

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
  const flash = useResultFlash();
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
      aria-busy={pending || undefined}
      data-state={pending ? undefined : flash}
      className={`lf-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-[14px] font-bold ${tone} ${className}`}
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
  useEffect(() => {
    if (state.next) window.location.assign(state.next);
  }, [state.next]);
  return (
    <FormResult.Provider value={state}>
      <form action={formAction} className={className}>
        {children}
        <FormMessages state={state} />
      </form>
    </FormResult.Provider>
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

/** Submit button that asks "are you sure?" first (for deletes). */
export function ConfirmSubmit({ children, question, className = "" }: { children: ReactNode; question: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
      className={`lf-btn inline-flex min-h-10 items-center justify-center rounded-md border border-red-300 bg-white px-3 text-[13px] font-bold text-red-800 hover:bg-red-50 ${className}`}
    >
      {pending ? "Deleting…" : children}
    </button>
  );
}
