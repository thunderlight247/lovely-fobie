"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type RevealVariant = "up" | "left" | "right" | "zoom" | "fade";

interface RevealProps {
  children: ReactNode;
  /** Position in a group; each step delays the entrance by 0.1s. */
  order?: number;
  /** Entrance direction. Defaults to a 2rem slide up (the reference's fade-up). */
  variant?: RevealVariant;
  /** Animate direct children one after another instead of the block as a whole. */
  stagger?: boolean;
  className?: string;
}

/**
 * Plays a one-time entrance when the block scrolls into view.
 * Motion is pure CSS (globals.css), disabled for reduced-motion users,
 * and content stays visible if JavaScript never runs.
 */
export function Reveal({ children, order = 0, variant = "up", stagger = false, className = "" }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.shown = "";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-variant={variant}
      className={`${stagger ? "reveal-stagger" : "reveal"} ${className}`}
      style={{ "--order": order } as CSSProperties}
    >
      {children}
    </div>
  );
}
