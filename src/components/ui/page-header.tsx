import Link from "next/link";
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
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center justify-center gap-2 text-sm text-[#999]">
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden>/</span>}
                {c.href ? (
                  <Link href={c.href} className="transition-colors hover:text-plum">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="section-title mt-4">{title}</h1>
        {children && <div className="mx-auto mt-4 max-w-2xl leading-relaxed text-ink/80">{children}</div>}
      </div>
      <Wave className="text-white" />
    </section>
  );
}
