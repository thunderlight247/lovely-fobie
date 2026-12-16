import Image from "@/components/ui/image";
import Link from "next/link";
import { AmbientClip } from "@/components/ui/video";
import { Reveal } from "@/components/ui/reveal";
import { siteImage } from "@/lib/server/catalog";
import { spotVideo } from "@/lib/server/videos";

type Tile = { kind: "image"; slot: string } | { kind: "video"; spot: string; src: string; poster: string; alt: string };

const TILES: Tile[] = [
  { kind: "image", slot: "gallery-1" },
  { kind: "image", slot: "gallery-2" },
  { kind: "image", slot: "gallery-3" },
  { kind: "video", spot: "home-clip-1", src: "/videos/studio-shoot-1.mp4", poster: "/videos/studio-shoot-1.jpg", alt: "Afro styling photo shoot" },
  { kind: "video", spot: "home-clip-2", src: "/videos/natural-hair-care.mp4", poster: "/videos/natural-hair-care.jpg", alt: "Natural hair care in progress" },
  { kind: "image", slot: "gallery-4" },
  { kind: "video", spot: "home-clip-3", src: "/videos/studio-shoot-2.mp4", poster: "/videos/studio-shoot-2.jpg", alt: "Glam portrait session" },
  { kind: "image", slot: "gallery-5" },
];

/** Reference "Inside The Salon" masonry gallery. */
export async function StudioGallery() {
  const tiles = await Promise.all(
    TILES.map(async (t) => {
      if (t.kind === "video") {
        // An uploaded video chosen for this clip in the Studio Desk replaces the original.
        const mine = await spotVideo(t.spot);
        return { ...t, key: t.spot, src: mine?.src ?? t.src, poster: mine?.poster ?? t.poster, alt: mine?.title || t.alt };
      }
      const photo = await siteImage(t.slot);
      return { kind: "image" as const, key: t.slot, src: photo.src, alt: photo.alt };
    }),
  );
  return (
    <section className="bg-mist px-6 pb-16 pt-10 lg:px-10">
      <Reveal stagger className="mx-auto max-w-[800px] text-center">
        <h2 className="section-title">Inside The Studio</h2>
        <p className="mt-4 text-[17px] leading-[26px]">
          Our space is made for women ready to embrace their natural texture and their glow. From custom consultations
          to finished looks, here&apos;s a peek at the work happening at Dave Junction.
        </p>
      </Reveal>
      <div className="mx-auto mt-10 max-w-[1200px] columns-2 gap-3 md:columns-3 [&>*]:mb-3">
        {tiles.map((t, i) => (
          <Reveal key={t.key} order={i % 3} variant="zoom" className="break-inside-avoid overflow-hidden">
            {t.kind === "image" ? (
              <div className={`relative ${i % 2 ? "aspect-[4/5]" : "aspect-[3/4]"}`}>
                <Image src={t.src} alt={t.alt} fill sizes="(min-width:768px) 400px, 50vw" className="settle object-cover" />
              </div>
            ) : (
              <AmbientClip src={t.src} poster={t.poster} label={t.alt} className="aspect-[4/5] w-full object-cover" />
            )}
          </Reveal>
        ))}
      </div>
      <div className="mt-8 text-center">
        <Link href="/gallery" className="btn-primary inline-flex px-8 py-[14px] text-[16px] tracking-[0.03em]">
          See More Of Our Work
        </Link>
      </div>
    </section>
  );
}
