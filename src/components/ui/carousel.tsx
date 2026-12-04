"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronIcon } from "./icons";

interface CarouselProps {
  children: ReactNode;
  label: string;
  /** Tailwind width classes for each slide. */
  slideClassName?: string;
}

/** Scroll-snap carousel with round edge arrows and gold page dots. */
export function Carousel({
  children,
  label,
  slideClassName = "w-[78%] sm:w-[46%] lg:w-[calc(25%-18px)]",
}: CarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setPages(Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth - 0.05)));
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setPage(atEnd ? Math.ceil(el.scrollWidth / el.clientWidth - 0.05) - 1 : Math.round(el.scrollLeft / el.clientWidth));
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const go = (target: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: target * el.clientWidth, behavior: "smooth" });
  };

  const arrow =
    "absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-white shadow-md transition-colors hover:bg-forest disabled:opacity-0 sm:flex";

  return (
    <div className="relative" role="region" aria-roledescription="carousel" aria-label={label}>
      <button type="button" aria-label="Previous" className={`${arrow} -left-5`} disabled={page === 0} onClick={() => go(page - 1)}>
        <ChevronIcon dir="left" />
      </button>
      <ul
        ref={track}
        onScroll={measure}
        className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2"
      >
        {Children.map(children, (child) => (
          <li className={`shrink-0 snap-start ${slideClassName}`}>{child}</li>
        ))}
      </ul>
      <button
        type="button"
        aria-label="Next"
        className={`${arrow} -right-5`}
        disabled={page >= pages - 1}
        onClick={() => go(page + 1)}
      >
        <ChevronIcon />
      </button>
      {pages > 1 && (
        <div className="mt-8 flex justify-center gap-2.5">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to page ${i + 1}`}
              aria-current={i === page}
              onClick={() => go(i)}
              className={`h-2.5 w-2.5 rounded-full border border-gold transition-colors ${i === page ? "bg-gold" : "bg-transparent"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
