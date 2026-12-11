import Link from "next/link";
import type { ReactNode } from "react";

/** A required consent tick box with links to the legal pages (opened in a new tab so progress is kept). */
export function ConsentBox({
  id,
  checked,
  onChange,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-white p-3 text-left text-[13px] leading-relaxed text-ink/80"
    >
      <input
        id={id}
        type="checkbox"
        required
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-[var(--color-forest)]"
      />
      <span>{children}</span>
    </label>
  );
}

export function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" className="font-semibold text-forest underline underline-offset-2">
      {children}
    </Link>
  );
}

/** Shown next to every Paystack amount: the customer pays Paystack's fee on top. */
export const PAYSTACK_FEE_NOTE =
  "Paystack adds a small processing fee (1.95%) when you pay. Your booking or product price stays the same.";
