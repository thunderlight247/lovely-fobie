"use client";

import { useState } from "react";
import { CONSULTATION_SPOT, GALLERY_SPOT, VIDEO_SPOTS, serviceSpot } from "@/lib/video-spots";
import { inputClass, labelClass } from "./styles";

export type SpotOptions = {
  services: { slug: string; name: string }[];
  categories: { id: number; name: string }[];
};

/** "Where it shows" picker, with a category when the Our Work page is chosen. */
export function VideoSpotFields({
  idPrefix,
  options,
  spot: initialSpot = "",
  category: initialCategory = null,
  onChange,
  isPrivate = false,
}: {
  idPrefix: string;
  /** A private consultation video: only sent to clients from their booking. */
  isPrivate?: boolean;
  options: SpotOptions;
  spot?: string;
  category?: number | null;
  onChange?: (spot: string, category: string) => void;
}) {
  const [spot, setSpot] = useState(initialSpot);
  const [category, setCategory] = useState(initialCategory ? String(initialCategory) : "");

  if (isPrivate) {
    return (
      <p className="rounded-lg bg-mist px-3 py-2 text-[13px] text-ink/75">
        <input type="hidden" name="spot" value={CONSULTATION_SPOT} />
        Private consultation video. Never on the website. Send it from a client&apos;s booking.
      </p>
    );
  }

  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-spot`} className={labelClass}>
          Where it shows
        </label>
        <select
          id={`${idPrefix}-spot`}
          name="spot"
          value={spot}
          onChange={(e) => {
            setSpot(e.target.value);
            onChange?.(e.target.value, category);
          }}
          className={inputClass}
        >
          <option value="">Not shown yet</option>
          <optgroup label="Pages">
            {VIDEO_SPOTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
            <option value={GALLERY_SPOT}>Our Work page (with your photos)</option>
          </optgroup>
          {options.services.length > 0 && (
            <optgroup label="A service's page">
              {options.services.map((s) => (
                <option key={s.slug} value={serviceSpot(s.slug)}>
                  Service: {s.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
      {spot === GALLERY_SPOT && options.categories.length > 0 && (
        <div>
          <label htmlFor={`${idPrefix}-category`} className={labelClass}>
            Category on the Our Work page
          </label>
          <select
            id={`${idPrefix}-category`}
            name="category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              onChange?.(spot, e.target.value);
            }}
            className={inputClass}
          >
            <option value="">No category</option>
            {options.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}
