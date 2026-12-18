"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Silent looping video that fills the top of the showcase, behind the words.
 * Phones get a lighter, taller cut. Nothing downloads until the page knows
 * which one to play, and anyone who prefers reduced motion keeps the still
 * picture. A small button pauses and plays it (WCAG 2.2.2).
 */
export function HeroVideo({
  src,
  phoneSrc,
  poster,
  phonePoster,
  label,
}: {
  src: string;
  phoneSrc?: string;
  poster: string;
  phonePoster?: string;
  label: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [chosen, setChosen] = useState<{ src: string; poster: string } | null>(null);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const phone = window.matchMedia("(max-width: 767px)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pick = phone && phoneSrc ? { src: phoneSrc, poster: phonePoster ?? poster } : { src, poster };
    setStill(reduced);
    setChosen(pick);
  }, [src, phoneSrc, poster, phonePoster]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !chosen || still) return;
    v.play().catch(() => setPaused(true));
  }, [chosen, still]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <>
      <video
        ref={ref}
        src={chosen && !still ? chosen.src : undefined}
        poster={chosen?.poster ?? phonePoster ?? poster}
        muted
        loop
        playsInline
        preload="auto"
        aria-label={label}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {chosen && !still && (
        <button
          type="button"
          onClick={toggle}
          aria-label={paused ? "Play the background video" : "Pause the background video"}
          className="absolute bottom-4 right-4 z-20 flex size-10 items-center justify-center rounded-full bg-ink/55 text-white backdrop-blur transition-colors hover:bg-ink/80"
        >
          {paused ? (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
              <path d="M7 5h3v14H7zM14 5h3v14h-3z" />
            </svg>
          )}
        </button>
      )}
    </>
  );
}
