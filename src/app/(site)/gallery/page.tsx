import type { Metadata } from "next";
import Link from "next/link";
import Image from "@/components/ui/image";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { SITE_IMAGE_SLOTS } from "@/lib/image-slots";
import { getCatalog } from "@/lib/server/catalog";
import { getGallery } from "@/lib/server/photo-library";
import { galleryVideos } from "@/lib/server/videos";
import { pagePhoto } from "@/lib/seo";
import { MAIN_HOME_PATH } from "@/lib/paths";

export async function generateMetadata(): Promise<Metadata> {
  const { photos } = await getGallery();
  let lead: { src: string; alt: string } | undefined = photos[0] ? { src: photos[0].src, alt: photos[0].alt } : undefined;
  if (!lead) {
    const slot = SITE_IMAGE_SLOTS.find((s) => s.group === "Inside The Studio gallery");
    const img = slot ? (await getCatalog()).images[slot.id] : undefined;
    if (img) lead = { src: img.src, alt: img.alt };
  }
  return {
    title: "Our Work | Lovely Fobie Glam & Health Consult",
    description: "Hair, makeup and bridal looks finished at Lovely Fobie Glam & Health Consult, Dave Junction, Ho.",
    ...pagePhoto(lead?.src, lead?.alt || "Finished look at Lovely Fobie"),
  };
}

type Shot = { key: string; src: string; alt: string; width: number | null; height: number | null; video?: { poster: string | null } };

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ categories, photos }, videos] = await Promise.all([getGallery(), galleryVideos()]);
  const requested = (await searchParams).category;
  const used = categories.filter((c) => photos.some((p) => p.categoryId === c.id) || videos.some((v) => v.categoryId === c.id));
  const active = used.find((c) => String(c.id) === requested);
  const categoryName = (id: number | null) => categories.find((c) => c.id === id)?.name;

  // Videos first, then photos, each newest first.
  let shots: Shot[] = [
    ...(active ? videos.filter((v) => v.categoryId === active.id) : videos).map((v) => ({
      key: `v${v.id}`,
      src: v.src,
      alt: v.title || (categoryName(v.categoryId) ? `${categoryName(v.categoryId)} video` : "Studio video"),
      width: v.width,
      height: v.height,
      video: { poster: v.poster },
    })),
    ...(active ? photos.filter((p) => p.categoryId === active.id) : photos).map((p) => ({
      key: String(p.id),
      src: p.src,
      alt: p.alt || (categoryName(p.categoryId) ?? "Finished look at Lovely Fobie"),
      width: p.width,
      height: p.height,
    })),
  ];
  if (!photos.length && !videos.length) {
    // Nothing added yet: show the home page gallery photos.
    const { images } = await getCatalog();
    shots = SITE_IMAGE_SLOTS.filter((s) => s.group === "Inside The Studio gallery").map((s) => ({
      key: s.id,
      src: images[s.id]?.src ?? s.src,
      alt: images[s.id]?.alt || s.alt,
      width: images[s.id]?.width ?? null,
      height: images[s.id]?.height ?? null,
    }));
  }

  const chip = (on: boolean) =>
    `inline-flex min-h-10 items-center rounded-full px-4 text-[14px] font-semibold transition-colors ${
      on ? "bg-forest text-white" : "bg-mist text-ink hover:bg-tint"
    }`;

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Our Work" }]} title="Our Work">
        Finished looks from the studio at Dave Junction. Tap a category to see more of the style you love, then book it.
      </PageHeader>
      <section className="px-6 pb-20 lg:px-10">
        {used.length > 0 && (
          <nav aria-label="Gallery categories" className="mx-auto mb-8 flex max-w-[1200px] flex-wrap justify-center gap-2">
            <Link href="/gallery" aria-current={!active ? "page" : undefined} className={chip(!active)} scroll={false}>
              All
            </Link>
            {used.map((c) => (
              <Link
                key={c.id}
                href={`/gallery?category=${c.id}`}
                aria-current={active?.id === c.id ? "page" : undefined}
                className={chip(active?.id === c.id)}
                scroll={false}
              >
                {c.name}
              </Link>
            ))}
          </nav>
        )}
        <div className="mx-auto max-w-[1200px] columns-2 gap-3 md:columns-3 [&>*]:mb-3">
          {shots.map((s, i) => (
            <Reveal key={s.key} order={i % 3} variant="zoom" className="break-inside-avoid overflow-hidden">
              {s.video ? (
                <video
                  src={s.src}
                  poster={s.video.poster ?? undefined}
                  controls
                  playsInline
                  preload={s.video.poster ? "none" : "metadata"}
                  aria-label={s.alt}
                  style={s.width && s.height ? { aspectRatio: `${s.width} / ${s.height}` } : undefined}
                  className="w-full bg-ink object-cover"
                />
              ) : s.width && s.height ? (
                <Image src={s.src} alt={s.alt} width={s.width} height={s.height} sizes="(min-width:768px) 400px, 50vw" className="h-auto w-full" />
              ) : (
                <div className="relative aspect-[4/5]">
                  <Image src={s.src} alt={s.alt} fill sizes="(min-width:768px) 400px, 50vw" className="object-cover" />
                </div>
              )}
            </Reveal>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/book" className="btn-primary inline-flex px-8 py-[15px] text-[17px] tracking-[0.03em]">
            Book Your Look
          </Link>
        </div>
      </section>
    </>
  );
}
