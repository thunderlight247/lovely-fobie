import Link from "next/link";
import type { AnnouncementSettings } from "@/lib/site-settings";

export function AnnouncementBar({ announcement }: { announcement: AnnouncementSettings }) {
  if (!announcement.show || !announcement.text) return null;
  return (
    <div
      role="region"
      aria-label="Announcement"
      className="flex min-h-[42px] items-center justify-center gap-3 bg-forest px-4 py-1.5 text-center text-[15px] text-white"
    >
      <span>{announcement.text}</span>
      {announcement.buttonLabel && (
        <Link
          href="/book"
          className="rounded-[2px] bg-white px-2.5 py-1 text-[15px] leading-none text-forest transition-colors hover:bg-gold hover:text-gold-ink"
        >
          {announcement.buttonLabel}
        </Link>
      )}
    </div>
  );
}
