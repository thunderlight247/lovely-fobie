import Link from "next/link";

export function AnnouncementBar() {
  return (
    <div className="bg-plum px-4 py-2 text-center text-[13px] text-white" role="region" aria-label="Announcement">
      <span className="mr-3">PharmD-led beauty &amp; skin consultations in Ho, appointments recommended.</span>
      <Link
        href="/contact"
        className="inline-block rounded-[3px] bg-white px-2.5 py-0.5 text-[13px] text-plum transition-colors hover:bg-gold hover:text-gold-ink"
      >
        Book Now
      </Link>
    </div>
  );
}
