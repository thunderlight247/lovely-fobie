/**
 * Places on the site where an uploaded video can show (Studio Desk → Videos).
 * Each fixed spot holds one video; when none is chosen the site keeps its
 * original file. "gallery" holds any number of videos on the Our Work page.
 * A service page spot is "service:<slug>".
 */

export interface VideoSpot {
  id: string;
  label: string;
  /** The original video the site shows when nothing is chosen. */
  fallback?: string;
  /** Silent looping clip (no sound plays). */
  silent?: boolean;
}

export const VIDEO_SPOTS: VideoSpot[] = [
  { id: "showcase-hero", label: "Showcase page: video behind the words at the top (plays silently)", fallback: "/videos/showcase-hero.mp4", silent: true },
  { id: "home-feature", label: "Client story video (not shown for now, saved for the showcase)", fallback: "/videos/client-story.mp4" },
  { id: "home-clip-1", label: "Studio clip 1 (not shown for now, saved for the showcase)", fallback: "/videos/studio-shoot-1.mp4", silent: true },
  { id: "home-clip-2", label: "Studio clip 2 (not shown for now, saved for the showcase)", fallback: "/videos/natural-hair-care.mp4", silent: true },
  { id: "home-clip-3", label: "Studio clip 3 (not shown for now, saved for the showcase)", fallback: "/videos/studio-shoot-2.mp4", silent: true },
  { id: "how-to-book", label: "How To Book page video", fallback: "/videos/how-to-book.mp4" },
];

export const SHOWCASE_HERO_SPOT = "showcase-hero";
export const GALLERY_SPOT = "gallery";
export const SERVICE_SPOT_PREFIX = "service:";

export const serviceSpot = (slug: string) => `${SERVICE_SPOT_PREFIX}${slug}`;

/** 200 MB: a few minutes of phone video. Sent in 10 MB pieces. */
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
export const VIDEO_PART_BYTES = 10 * 1024 * 1024;

export const VIDEO_TYPES: Record<string, { ext: "mp4" | "webm" | "mov"; serveAs: string }> = {
  "video/mp4": { ext: "mp4", serveAs: "video/mp4" },
  "video/webm": { ext: "webm", serveAs: "video/webm" },
  // iPhone .mov files: served as MP4, which is what most browsers expect.
  "video/quicktime": { ext: "mov", serveAs: "video/mp4" },
};

/** Public videos (served at /media) and private consultation videos (pvid/, only through a client's private link). */
export const PUBLIC_VIDEO_KEY = /^vid\/[a-z0-9-]{1,120}\.(mp4|webm|mov)$/;
export const PRIVATE_VIDEO_KEY = /^pvid\/[a-z0-9-]{1,120}\.(mp4|webm|mov)$/;
export const PRIVATE_POSTER_KEY = /^pvid\/poster-[a-f0-9]{16}\.(webp|png|jpg)$/;
export const VIDEO_KEY_PATTERN = /^p?vid\/[a-z0-9-]{1,120}\.(mp4|webm|mov)$/;

/** Private videos for clients of the online consultation (never on the public site). */
export const CONSULTATION_SPOT = "consultation";
