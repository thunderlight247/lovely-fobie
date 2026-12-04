import Link from "next/link";
import type React from "react";
import type { ReactNode } from "react";
import { Wave } from "./decor";

interface Crumb {
  label: string;
  href?: string;
}

/** Mist-grey title band with breadcrumb, closed by a wave into white. */
export function PageHeader({
  crumbs,
  title,
  children,
}: {
  crumbs: Crumb[];
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className="bg-mist">
      <div className="mx-auto max-w-4xl px-5 pb-6 pt-12 text-center sm:pt-16">
        <nav aria-label="Breadcrumb" className="intro intro-fade">
          <ol className="flex flex-wrap items-center justify-center gap-2 text-sm text-[#999]">
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden>/</span>}
                {c.href ? (
                  <Link href={c.href} className="transition-colors hover:text-forest">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 style={{ "--d": "0.1s" } as React.CSSProperties} className="intro section-title mt-4">{title}</h1>
        {children && <div style={{ "--d": "0.22s" } as React.CSSProperties} className="intro mx-auto mt-4 max-w-2xl leading-relaxed text-ink/80">{children}</div>}
      </div>
      <Wave className="text-white" />
    </section>
  );
}
