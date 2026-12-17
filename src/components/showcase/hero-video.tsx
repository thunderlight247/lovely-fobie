"use client";

import { useEffect, useRef } from "react";

/**
 * Silent looping video that fills the showcase opening. It only shows once a
 * video is chosen in the Studio Desk (Videos → "Showcase page: opening video");
 * until then the opening photo shows. Stays on its still poster for anyone
 * who prefers reduced motion.
 */
export function HeroVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().catch(() => {});
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
