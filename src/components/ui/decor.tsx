/** Organic wave used at every colour change between sections. */
export function Wave({
  className = "",
  flip = false,
}: {
  /** Set the fill with a text colour class, e.g. `text-plum`. */
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={`block h-12 w-full sm:h-20 lg:h-28 ${flip ? "rotate-180" : ""} ${className}`}
    >
      <path
        fill="currentColor"
        d="M0 72c160-38 340-60 560-40 230 21 360 70 560 64 130-4 230-30 320-58V120H0Z"
      />
    </svg>
  );
}

/** Faint repeating wordmark behind brand bands. */
export function WordTexture({ word = "GLAM", className = "" }: { word?: string; className?: string }) {
  const row = Array.from({ length: 24 }, () => word).join("   ");
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 select-none overflow-hidden font-sans text-[26px] font-semibold uppercase leading-[46px] tracking-[0.45em] ${className}`}
    >
      {Array.from({ length: 40 }, (_, i) => (
        <div key={i} className="whitespace-nowrap" style={{ marginLeft: i % 2 ? "-3.2em" : 0 }}>
          {row}
        </div>
      ))}
    </div>
  );
}

/** Flowing contour lines drawn behind portrait images. */
export function ContourLines({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 400" fill="none" className={className}>
      {Array.from({ length: 9 }, (_, i) => {
        const r = 70 + i * 16;
        return (
          <path
            key={i}
            stroke="currentColor"
            strokeWidth="1.2"
            d={`M${200 - r} 200c0-${r * 0.62} ${r * 0.48}-${r} ${r}-${r}s${r * 1.05} ${r * 0.5} ${r} ${r * 0.98}-${r * 0.5} ${r * 1.02}-${r * 0.98} ${r * 1.02}S${200 - r} ${200 + r * 0.6} ${200 - r} 200Z`}
          />
        );
      })}
    </svg>
  );
}
