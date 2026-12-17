"use client";

import { useState } from "react";
import Image from "@/components/ui/image";

export interface ShowcaseShot {
  key: string;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  /** Filter group shown as a chip ("Photo Shoot", "Hair", "Makeup", …). */
  group: string;
}

/**
 * Photo wall on the showcase page with filter chips. Groups come from the
 * photos themselves, so a category with no photos never shows a chip.
 */
export function ShowcaseGallery({ shots }: { shots: ShowcaseShot[] }) {
  const groups = [...new Set(shots.map((s) => s.group))];
  const [active, setActive] = useState<string | null>(null);
  const shown = active ? shots.filter((s) => s.group === active) : shots;

  const chip = (on: boolean) =>
    `inline-flex min-h-10 items-center rounded-full px-4 text-[14px] font-semibold transition-colors ${
      on ? "bg-forest text-white" : "bg-white text-ink shadow-[0_1px_0_var(--color-line)] hover:bg-tint"
    }`;

  return (
    <>
      {groups.length > 1 && (
        <div role="group" aria-label="Show photos by type" className="mx-auto mb-8 flex max-w-[1200px] flex-wrap justify-center gap-2">
          <button type="button" aria-pressed={!active} onClick={() => setActive(null)} className={chip(!active)}>
            All
          </button>
          {groups.map((g) => (
            <button key={g} type="button" aria-pressed={active === g} onClick={() => setActive(g)} className={chip(active === g)}>
              {g}
            </button>
          ))}
        </div>
      )}
      <div className="mx-auto max-w-[1200px] columns-2 gap-3 md:columns-3 lg:columns-4 [&>*]:mb-3">
        {shown.map((s) => (
          <figure key={s.key} className="break-inside-avoid overflow-hidden rounded-[4px] bg-mist">
            {s.width && s.height ? (
              <Image src={s.src} alt={s.alt} width={s.width} height={s.height} sizes="(min-width:1024px) 300px, (min-width:768px) 33vw, 50vw" className="h-auto w-full" />
            ) : (
              <div className="relative aspect-[4/5]">
                <Image src={s.src} alt={s.alt} fill sizes="(min-width:1024px) 300px, (min-width:768px) 33vw, 50vw" className="object-cover" />
              </div>
            )}
          </figure>
        ))}
      </div>
    </>
  );
}
