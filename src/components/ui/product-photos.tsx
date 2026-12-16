"use client";

import { useRef, useState } from "react";
import Image from "@/components/ui/image";

/**
 * A product's main photo plus its extra photos (added from the Studio Desk):
 * swipe sideways on a phone, or use the arrows and dots.
 */
export function ProductPhotos({ photos, sizes, name }: { photos: { src: string; alt: string }[]; sizes: string; name: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function go(i: number) {
    const el = strip.current;
    if (!el) return;
    const next = (i + photos.length) % photos.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="relative h-full w-full" role="group" aria-roledescription="carousel" aria-label={`Photos of ${name}`}>
      <div
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="flex h-full w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((p, i) => (
          <div key={p.src + i} className="relative h-full w-full shrink-0 snap-center" aria-label={`Photo ${i + 1} of ${photos.length}`}>
            <Image src={p.src} alt={p.alt} fill sizes={sizes} className="object-cover" />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => go(index - 1)}
        aria-label="Previous photo"
        className="absolute left-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink shadow hover:bg-white"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        aria-label="Next photo"
        className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink shadow hover:bg-white"
      >
        ›
      </button>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
        {photos.map((p, i) => (
          <button
            key={p.src + i}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show photo ${i + 1}`}
            aria-current={i === index || undefined}
            className={`size-2 rounded-full ${i === index ? "bg-forest" : "bg-white/80 ring-1 ring-ink/20"}`}
          />
        ))}
      </div>
    </div>
  );
}
