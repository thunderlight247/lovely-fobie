import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { DEFAULT_BOOKING_TEXT, whatsappHref } from "@/lib/site-settings";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";
import { findVideoShare, recordShareOpen } from "@/lib/server/video-shares";
import { getVideos } from "@/lib/server/videos";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Your Consultation Videos | Lovely Fobie",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

/** A client's private page with the consultation videos the studio sent them. */
export default async function WatchPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDb();
  const share = db ? await findVideoShare(db, token) : null;
  const videos = share ? (await getVideos()).filter((v) => v.isPrivate && share.videoIds.includes(v.id)).reverse() : [];

  if (!share || videos.length === 0) {
    return (
      <>
        <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Your Videos" }]} title="Link Not Active">
          This video link has expired or was turned off. Message us on WhatsApp and we will send you a new one.
        </PageHeader>
        <div className="px-5 pb-16 text-center">
          <a href={whatsappHref((await getCatalog()).settings.contact, DEFAULT_BOOKING_TEXT)} target="_blank" rel="noopener noreferrer" className="btn-primary px-8 py-3.5">
            Message Us On WhatsApp
          </a>
        </div>
      </>
    );
  }

  await recordShareOpen(db!, share.id).catch(() => {});
  const firstName = share.client_name.split(" ")[0];
  const until = new Date(share.expires_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Accra" });

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Your Videos" }]} title={`Hello, ${firstName}`}>
        Here {videos.length === 1 ? "is your consultation video" : "are your consultation videos"} from Lovely Fobie. This link is just
        for you and works until {until}.
      </PageHeader>
      <section className="px-5 pb-16 lg:px-10">
        <ul className="mx-auto grid max-w-[1100px] gap-10 md:grid-cols-2">
          {videos.map((v) => (
            <li key={v.id}>
              <video
                src={`/watch/${token}/${v.id}`}
                poster={v.posterKey ? `/watch/${token}/${v.id}?poster=1` : undefined}
                controls
                playsInline
                preload={v.posterKey ? "none" : "metadata"}
                controlsList="nodownload"
                aria-label={v.title || "Consultation video"}
                className="aspect-video w-full rounded-[6px] bg-ink object-contain shadow-[0_10px_30px_rgb(15_59_39/0.2)]"
              />
              {v.title && <p className="mt-3 text-center text-[18px] font-semibold">{v.title}</p>}
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-12 max-w-xl text-center text-[14px] text-ink/70">
          Questions? <Link href="/book" className="font-semibold text-forest underline underline-offset-4">Book a follow-up</Link> or message us
          on WhatsApp.
        </p>
      </section>
    </>
  );
}
