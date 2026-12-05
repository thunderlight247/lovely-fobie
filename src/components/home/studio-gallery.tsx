import Image from "next/image";
import { AmbientClip } from "@/components/ui/video";
import { Reveal } from "@/components/ui/reveal";

type Tile = { kind: "image"; src: string; alt: string } | { kind: "video"; src: string; poster: string; alt: string };

const TILES: Tile[] = [
  { kind: "image", src: "/images/lf/client-twists.jpg", alt: "Twist-out finished in the studio" },
  { kind: "image", src: "/images/lf/client-waves.jpg", alt: "Client with soft, defined waves and glam makeup" },
  { kind: "image", src: "/images/lf/studio-1.jpg", alt: "Silk press with sculpted curls" },
  { kind: "video", src: "/videos/studio-shoot-1.mp4", poster: "/videos/studio-shoot-1.jpg", alt: "Afro styling photo shoot" },
  { kind: "video", src: "/videos/natural-hair-care.mp4", poster: "/videos/natural-hair-care.jpg", alt: "Natural hair care in progress" },
  { kind: "image", src: "/images/lf/studio-2.jpg", alt: "Side profile of a finished silk press" },
  { kind: "video", src: "/videos/studio-shoot-2.mp4", poster: "/videos/studio-shoot-2.jpg", alt: "Glam portrait session" },
  { kind: "image", src: "/images/lf/t-silk-press-glam.jpg", alt: "Finished glam with a sculpted silk press" },
];

/** Reference "Inside The Salon" masonry gallery. */
export function StudioGallery() {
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
        {TILES.map((t, i) => (
          <Reveal key={t.src} order={i % 3} variant="zoom" className="break-inside-avoid overflow-hidden">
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
    </section>
  );
}
