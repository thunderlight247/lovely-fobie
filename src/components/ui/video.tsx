"use client";

import { useEffect, useRef, useState } from "react";
import { PlayIcon } from "./icons";

/** Portrait clip in a landscape frame, blurred poster behind, round play button. */
export function FeatureVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-[16/10] overflow-hidden bg-ink">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl brightness-75" />
      <video
        ref={ref}
        src={src}
        poster={poster}
        preload="none"
        playsInline
        controls={playing}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        className="relative mx-auto h-full"
        aria-label={label}
      />
      {!playing && (
        <button
          type="button"
          onClick={() => ref.current?.play()}
          className="group absolute inset-0 flex items-center justify-center"
          aria-label={`Play video: ${label}`}
        >
          <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-white bg-white/15 text-white backdrop-blur-sm transition-transform group-hover:scale-110">
            <PlayIcon width={30} height={30} className="ml-1" />
          </span>
        </button>
      )}
    </div>
  );
}

/** Silent looping clip that only plays while on screen and when motion is allowed. */
export function AmbientClip({ src, poster, label, className = "" }: { src: string; poster: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), {
      threshold: 0.3,
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      className={className}
    />
  );
}
