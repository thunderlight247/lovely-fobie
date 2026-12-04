import Link from "next/link";

export function AnnouncementBar() {
  return (
    <div
      role="region"
      aria-label="Announcement"
      className="flex min-h-[42px] items-center justify-center gap-3 bg-forest px-4 py-1.5 text-center text-[15px] text-white"
    >
      <span>Book your appointment today!</span>
      <Link
        href="/contact"
        className="rounded-[2px] bg-white px-2.5 py-1 text-[15px] leading-none text-forest transition-colors hover:bg-gold hover:text-gold-ink"
      >
        Book Now
      </Link>
    </div>
  );
}
