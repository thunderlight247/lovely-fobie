import Link from "next/link";
import type { ReactNode } from "react";

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[30px] leading-tight text-forest-deep sm:text-[34px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-ink/75">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-white p-4 shadow-[0_2px_12px_rgb(14_85_54/0.07)] sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="text-[19px] leading-tight text-forest-deep">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[14px] text-ink/65">{children}</p>;
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "quiet" }) {
  const tone = variant === "primary" ? "bg-forest text-white hover:bg-forest-deep" : "border border-line bg-white text-ink hover:border-forest hover:text-forest";
  return (
    <Link href={href} className={`inline-flex min-h-11 items-center justify-center rounded-md px-4 text-[14px] font-bold transition-colors ${tone}`}>
      {children}
    </Link>
  );
}

export function Tabs({ items }: { items: { href: string; label: string; count?: number; active: boolean }[] }) {
  return (
    <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex w-max gap-2">
        {items.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.active ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors ${
              t.active ? "bg-forest text-white" : "bg-white text-ink hover:bg-tint"
            }`}
          >
            {t.label}
            {t.count !== undefined && <span className={`text-[12px] ${t.active ? "text-white/80" : "text-ink/55"}`}>{t.count}</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
