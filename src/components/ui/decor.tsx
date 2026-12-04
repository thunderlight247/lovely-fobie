/* Shapes measured from the reference captures (rea-notes.md §2). */

const WAVES = {
  /** Gentle divider used between most bands. */
  soft: "M0 72c160-38 340-60 560-40 230 21 360 70 560 64 130-4 230-30 320-58V120H0Z",
  /** Hero → forest: high on the left, dips, rises, falls away right. */
  hero: "M0 18C150 70 300 150 520 150 760 150 980 70 1150 76c150 5 230 50 290 94V200H0Z",
  /** Plum → white: white swell rising toward the right. */
  rise: "M0 150C380 128 880 96 1440 0V160H0Z",
} as const;

const BOXES = { soft: "0 0 1440 120", hero: "0 0 1440 200", rise: "0 0 1440 160" } as const;

export function Wave({
  className = "",
  flip = false,
  shape = "soft",
}: {
  /** Set the fill with a text colour class, e.g. `text-forest`. */
  className?: string;
  flip?: boolean;
  shape?: keyof typeof WAVES;
}) {
  return (
    <svg
      aria-hidden
      viewBox={BOXES[shape]}
      preserveAspectRatio="none"
      className={`block w-full ${flip ? "rotate-180" : ""} ${className}`}
    >
      <path fill="currentColor" d={WAVES[shape]} />
    </svg>
  );
}

/** Faint repeating word rows, as on the reference's forest bands. */
export function WordTexture({
  word = "GLAM",
  rows = 8,
  className = "",
}: {
  word?: string;
  rows?: number;
  className?: string;
}) {
  const row = Array.from({ length: 22 }, () => word).join("  ");
  return (
    <div
      aria-hidden
      className={`pointer-events-none select-none overflow-hidden font-sans text-[26px] font-semibold uppercase leading-[46px] tracking-[0.42em] ${className}`}
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="whitespace-nowrap" style={{ marginLeft: i % 2 ? "-2.6em" : "-0.6em" }}>
          {row}
        </div>
      ))}
    </div>
  );
}

/** Topographic contour art placed behind cut-out portraits. */
export function Contours({ tone = "grey", className = "" }: { tone?: "grey" | "green"; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      aria-hidden
      alt=""
      src={tone === "green" ? "/images/lf/contours-green.svg" : "/images/lf/contours.svg"}
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
