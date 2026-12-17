import type { Metadata } from "next";
import Link from "next/link";
import Image from "@/components/ui/image";
import { Reveal } from "@/components/ui/reveal";
import { Wave } from "@/components/ui/decor";
import { ProductCard } from "@/components/ui/product-card";
import { ChevronIcon } from "@/components/ui/icons";
import { StudioInfoCards } from "@/components/studio-info";
import { HeroVideo } from "@/components/showcase/hero-video";
import { ReviewsBand } from "@/components/home/reviews-band";
import { ShowcaseGallery, type ShowcaseShot } from "@/components/showcase/showcase-gallery";
import { SITE_IMAGE_SLOTS } from "@/lib/image-slots";
import { MAIN_HOME_PATH } from "@/lib/paths";
import { BUSINESS } from "@/lib/site";
import { pagePhoto } from "@/lib/seo";
import { getCatalog } from "@/lib/server/catalog";
import { getGallery } from "@/lib/server/photo-library";
import { spotVideo } from "@/lib/server/videos";
import { SHOWCASE_HERO_SPOT } from "@/lib/video-spots";

/**
 * The showcase: the front door of the site at "/". Laid out like an
 * editorial salon homepage (Light's reference, 17 Dec 2026): full-bleed
 * opening with a place for a video, a scrolling strip, About Us with the
 * founder, numbered services, booking, our work, products, reviews, then
 * hours and policy. The main homepage (/home) keeps the shop, guides,
 * treatments and booking paths. Everything but the photo shoot comes from
 * the Studio Desk, so it stays current by itself.
 */

/** Studio photo shoot Light added for this page (public/images/showcase). One is the founder photo (FOUNDER_PHOTO); the rest show looks. */
const SHOOT: { src: string; width: number; height: number; alt: string }[] = [
  { src: "/images/showcase/shoot-1.jpg", width: 1280, height: 854, alt: "Smiling woman with a full natural afro in a floral corset top" },
  { src: "/images/showcase/shoot-2.jpg", width: 914, height: 1280, alt: "Natural afro and soft glam, laughing in a floral corset top" },
  { src: "/images/showcase/shoot-3.jpg", width: 914, height: 1280, alt: "Full natural afro styled for a studio photo shoot" },
  { src: "/images/showcase/shoot-4.jpg", width: 914, height: 1280, alt: "Hands in her natural hair, eyes closed, soft glam makeup" },
  { src: "/images/showcase/shoot-5.jpg", width: 914, height: 1280, alt: "Natural afro and glowing skin, posing with one hand on the hip" },
  { src: "/images/showcase/shoot-6.jpg", width: 914, height: 1280, alt: "Full-length studio portrait in a floral top and light jeans" },
  { src: "/images/showcase/shoot-7.jpg", width: 914, height: 1280, alt: "Smiling full-length pose with a natural afro" },
  { src: "/images/showcase/shoot-8.jpg", width: 914, height: 1280, alt: "Seated portrait with a voluminous natural afro" },
];

/** The one shoot photo used as the founder photo (Light, 17 Dec 2026). */
const FOUNDER_PHOTO = 4;

const VALUES = [
  { title: "Embrace Inner Strength", body: "Care that starts with your health, so your hair and skin are strong, not just styled." },
  { title: "Radiate Confidence", body: "Makeup and finished looks that feel like you, from soft glam to your wedding day." },
  { title: "Prioritise Self-Care", body: "Time to unwind and refresh, with products to keep your results going at home." },
];

const STEPS = [
  { title: "Pick your service", body: "Choose hair, makeup, bridal, skincare or training, then the service you want. Every price is shown.", image: "/images/how-to/step-2.png" },
  { title: "Choose your day and time", body: "Answer a few quick questions, then pick a day we are open and a start time.", image: "/images/how-to/step-4.png" },
  { title: "Pay 50% and you're booked", body: "Pay half by Mobile Money or card. We confirm by SMS, remind you before your visit, and you pay the rest at the studio.", image: "/images/how-to/step-6.png" },
];

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Lovely Fobie Glam & Health Consult | Hair, Makeup & Skincare in Ho",
    description:
      "See our work, how booking works and what we offer: natural hair care, makeup, bridal and PharmD-led skincare at Dave Junction, Ho, Volta Region.",
    ...pagePhoto(SHOOT[0].src, SHOOT[0].alt),
  };
}

export default async function ShowcasePage() {
  const [{ pillars, treatments, products, images }, { categories, photos }, heroVideo] = await Promise.all([
    getCatalog(),
    getGallery(),
    spotVideo(SHOWCASE_HERO_SPOT),
  ]);

  // Photo wall: looks from the photo shoot (not the founder photo, and not
  // the two opening photos), the Our Work photos from the Studio Desk by
  // their category, then the studio photos.
  const categoryName = (id: number | null) => categories.find((c) => c.id === id)?.name;
  const shots: ShowcaseShot[] = [
    ...SHOOT.map((p, i) => ({ key: `shoot-${i + 1}`, ...p, group: "Photo Shoot", i }))
      .filter(({ i }) => i > 1 && i !== FOUNDER_PHOTO)
      .map(({ i: _i, ...shot }) => shot),
    ...photos.slice(0, 8).map((p) => ({
      key: `g${p.id}`,
      src: p.src,
      alt: p.alt || `${categoryName(p.categoryId) ?? "Finished look"} at Lovely Fobie`,
      width: p.width,
      height: p.height,
      group: categoryName(p.categoryId) ?? "Our Work",
    })),
    ...SITE_IMAGE_SLOTS.filter((s) => s.group === "Inside The Studio gallery").map((s) => ({
      key: s.id,
      src: images[s.id]?.src ?? s.src,
      alt: images[s.id]?.alt || s.alt,
      width: images[s.id]?.width ?? null,
      height: images[s.id]?.height ?? null,
      group: "In The Studio",
    })),
  ];

  // Only service areas that have something bookable.
  const areas = pillars
    .map((p) => ({ ...p, count: treatments.filter((t) => t.category === p.id).length }))
    .filter((p) => p.count > 0);
  const featured = products.filter((p) => p.featured);
  const highlightProducts = (featured.length >= 4 ? featured : [...featured, ...products.filter((p) => !p.featured)]).slice(0, 4);
  const founder = SHOOT[FOUNDER_PHOTO];
  const strip = [...areas.map((a) => a.title), "Dave Junction, Ho"];

  return (
    <>
      {/* Opening: full-bleed photo, or the video chosen in the Studio Desk
          (Videos → "Showcase page: opening video"). Phone: picture on top,
          words below it so they never cover the face. */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <div className="relative aspect-[4/5] max-h-[72svh] w-full md:hidden">
          {heroVideo ? (
            <HeroVideo src={heroVideo.src} poster={heroVideo.poster ?? SHOOT[1].src} label={heroVideo.title || "Lovely Fobie studio video"} />
          ) : (
            <Image src={SHOOT[1].src} alt={SHOOT[1].alt} fill priority sizes="100vw" className="object-cover object-[50%_15%]" />
          )}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
        </div>
        <div className="absolute inset-0 -z-10 hidden md:block">
          {heroVideo ? (
            <HeroVideo src={heroVideo.src} poster={heroVideo.poster ?? SHOOT[0].src} label={heroVideo.title || "Lovely Fobie studio video"} />
          ) : (
            <Image src={SHOOT[0].src} alt={SHOOT[0].alt} fill sizes="100vw" className="object-cover object-[60%_30%]" />
          )}
        </div>
        <div aria-hidden className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-ink/85 via-ink/45 to-transparent md:block" />
        <div className="relative mx-auto -mt-10 max-w-[1300px] px-6 pb-12 md:mt-0 md:flex md:min-h-[min(720px,88svh)] md:items-end md:px-10 md:pb-20 md:pt-24">
          <Reveal stagger className="max-w-[600px]">
            <p className="text-[13px] font-bold uppercase tracking-[0.18em] text-gold">Dave Junction, Ho</p>
            <h1 className="mt-3 text-[46px] leading-[1.02] sm:text-[60px] lg:text-[76px]">Where Health Meets Glamour</h1>
            {areas.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-white/90 sm:text-[16px]">
                {areas.map((a) => (
                  <li key={a.id} className="flex items-center gap-2">
                    <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
                    {a.title}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/book" className="btn-primary w-full px-8 py-4 text-[17px] sm:w-auto">
                Book Now
              </Link>
              <Link
                href={MAIN_HOME_PATH}
                className="inline-flex w-full items-center justify-center rounded-[2px] border-2 border-white px-8 py-4 text-[17px] font-bold text-white transition-colors hover:bg-white hover:text-forest sm:w-auto"
              >
                Go To Main Site
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Scrolling strip of what we do. Holds still for reduced motion. */}
      <div className="overflow-hidden border-y border-gold/30 bg-forest-deep py-4 text-[15px] font-semibold uppercase tracking-[0.14em] text-gold sm:text-[16px]">
        <div className="showcase-ticker flex w-max">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
              {strip.map((t) => (
                <li key={t} className="flex items-center whitespace-nowrap">
                  <span className="px-6">{t}</span>
                  <span aria-hidden className="size-1.5 rotate-45 bg-gold/70" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      {/* About Us and the founder */}
      <section id="about" className="scroll-mt-20 bg-white px-6 py-16 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-[1200px]">
          <Reveal stagger className="max-w-[820px]">
            <p className="eyebrow text-forest">About Us</p>
            <h2 className="mt-3 text-[34px] leading-[1.1] sm:text-[44px] lg:text-[56px]">Luxury beauty, grounded in health.</h2>
            <p className="mt-6 max-w-[640px] text-[17px] leading-[28px] text-ink/85">
              We bring together luxurious beauty treatments and holistic care that refresh the body, mind and soul. Every visit is made
              for you, so you leave ready to carry on with <strong>confidence, strength and balance.</strong> In partnership with{" "}
              {BUSINESS.partner}.
            </p>
          </Reveal>
          <ul className="mt-12 grid gap-8 border-t border-tint pt-10 sm:grid-cols-3">
            {VALUES.map((v, i) => (
              <li key={v.title}>
                <Reveal order={i}>
                  <p className="font-serif text-[15px] text-gold">0{i + 1}</p>
                  <h3 className="mt-2 text-[22px] leading-tight">{v.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink/75">{v.body}</p>
                </Reveal>
              </li>
            ))}
          </ul>

          <div className="mt-16 grid items-center gap-8 md:grid-cols-[minmax(0,420px)_1fr] md:gap-14">
            <Reveal variant="left" className="relative aspect-[4/5] w-full overflow-hidden rounded-[4px] bg-mist">
              <Image src={founder.src} alt="The founder of Lovely Fobie Glam & Health Consult" fill sizes="(min-width:768px) 420px, 100vw" className="object-cover object-top" />
            </Reveal>
            <Reveal stagger>
              <p className="eyebrow text-forest">Meet Our Founder</p>
              <p className="mt-3 text-[28px] leading-tight sm:text-[36px]">Founder, Lovely Fobie Glam &amp; Health Consult</p>
              <p className="mt-4 max-w-[480px] text-[17px] leading-[27px] text-ink/80">
                The vision behind the studio at Dave Junction: natural hair care, glam and PharmD-led skincare under one roof.
              </p>
              <Link href="/book" className="mt-6 inline-flex items-center gap-1.5 font-bold text-forest hover:underline">
                Book a visit <ChevronIcon width={16} height={16} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Services: numbered rows, then a swipeable row of photos */}
      {areas.length > 0 && (
        <section className="bg-mist px-6 py-16 lg:px-10 lg:py-20">
          <div className="mx-auto max-w-[1200px]">
            <Reveal stagger className="max-w-[760px]">
              <p className="eyebrow text-forest">What We Do</p>
              <h2 className="section-title mt-2">Our Services</h2>
            </Reveal>
            <ol className="mt-10 border-t border-ink/15">
              {areas.map((a, i) => (
                <li key={a.id} className="border-b border-ink/15">
                  <Link href={`/services/${a.id}`} className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 py-5 sm:gap-8">
                    <span className="font-serif text-[15px] text-gold">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="block text-[22px] leading-tight transition-colors group-hover:text-forest sm:text-[28px]">{a.title}</span>
                      <span className="mt-1 block text-[14px] text-ink/70">
                        {a.subtitle} · {a.count} {a.count === 1 ? "service" : "services"}
                      </span>
                    </span>
                    <ChevronIcon width={22} height={22} className="text-forest transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          <ul className="-mx-6 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 lg:mx-auto lg:max-w-[1200px] lg:px-0">
            {areas.map((a) => (
              <li key={a.id} className="w-[72%] shrink-0 snap-start sm:w-[300px]">
                <Link href={`/book/${a.id}`} className="group block">
                  <span className="relative block aspect-[3/4] overflow-hidden rounded-[4px]">
                    <Image src={a.images[1]} alt="" fill sizes="300px" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                  </span>
                  <span className="mt-3 block font-serif text-[20px] leading-tight">{a.title}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-[14px] font-bold text-forest">
                    Book <ChevronIcon width={14} height={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <Link href="/pricing" className="btn-primary inline-flex px-8 py-3.5">
              See Every Service And Price
            </Link>
          </div>
        </section>
      )}

      {/* How booking works */}
      <section className="bg-white px-6 py-16 lg:px-10">
        <Reveal stagger className="mx-auto max-w-[760px] text-center">
          <p className="eyebrow text-forest">How Booking Works</p>
          <h2 className="section-title mt-2">Booked In Three Steps</h2>
          <p className="mt-4 text-[17px] leading-[26px]">It takes a few minutes on your phone, and you don&apos;t need an account.</p>
        </Reveal>
        <ol className="mx-auto mt-10 grid max-w-[1100px] gap-10 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Reveal order={i} className="flex h-full flex-col items-center text-center">
                <div className="relative aspect-[390/560] w-full max-w-[220px] overflow-hidden rounded-[18px] border-[6px] border-ink bg-white shadow-lg">
                  <Image src={s.image} alt={`Step ${i + 1}: ${s.title}`} fill sizes="220px" className="object-cover object-top" />
                </div>
                <h3 className="mt-5 text-[22px] leading-tight">
                  <span className="mr-2 inline-flex size-8 items-center justify-center rounded-full bg-forest align-middle text-[15px] font-bold text-white">{i + 1}</span>
                  {s.title}
                </h3>
                <p className="mt-2 max-w-[320px] text-[15px] leading-relaxed text-ink/80">{s.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/book" className="btn-primary w-full max-w-[260px] py-4">
            Book Now
          </Link>
          <Link href="/how-to-book" className="btn-light w-full max-w-[260px] border border-forest/30 py-4">
            See The Full Guide
          </Link>
        </div>
      </section>

      {/* Photo wall */}
      <section id="our-work" className="scroll-mt-20 bg-mist px-4 pb-16 pt-14 sm:px-6 lg:px-10">
        <Reveal stagger className="mx-auto mb-8 max-w-[760px] text-center">
          <p className="eyebrow text-forest">Our Work</p>
          <h2 className="section-title mt-2">Looks We Love</h2>
          <p className="mt-4 text-[17px] leading-[26px]">Finished looks from our photo shoot and the studio floor at Dave Junction.</p>
        </Reveal>
        <ShowcaseGallery shots={shots} />
        <div className="mt-8 text-center">
          <Link href="/gallery" className="btn-light inline-flex border border-forest/30 px-8 py-3.5">
            See All Our Work
          </Link>
        </div>
      </section>

      {/* Products */}
      {highlightProducts.length > 0 && (
        <section className="bg-white px-6 pb-16 pt-4 lg:px-10">
          <Reveal stagger className="mx-auto max-w-[760px] text-center">
            <p className="eyebrow text-forest">Shop</p>
            <h2 className="section-title mt-2">Products Our Clients Love</h2>
            <p className="mt-4 text-[17px] leading-[26px]">Hair and skincare we use in the studio, to keep your results going at home.</p>
          </Reveal>
          <ul className="mx-auto mt-10 grid max-w-[1200px] grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
            {highlightProducts.map((p, i) => (
              <li key={p.slug}>
                <Reveal order={i % 2} className="h-full">
                  <ProductCard product={p} />
                </Reveal>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <Link href="/products" className="btn-primary inline-flex px-8 py-3.5">
              Shop All Products
            </Link>
          </div>
        </section>
      )}

      <ReviewsBand />

      {/* Visit: booking, hours and policy (moved here from the main homepage) */}
      <section id="policy" className="scroll-mt-20 bg-white">
        <div className="bg-mist">
          <Wave className="-mb-px h-16 text-forest sm:h-24" />
        </div>
        <div className="bg-forest px-6 pb-14 pt-6 text-white lg:px-10">
          <Reveal stagger className="mx-auto max-w-[760px] text-center">
            <p className="eyebrow text-gold">Visit The Studio</p>
            <h2 className="section-title mt-2 text-white">Book Online, Then Come See Us</h2>
            <p className="mt-4 text-[17px] leading-[26px] text-white/90">
              Pick your service and time online and pay half to hold it. We confirm by SMS and remind you before your visit.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/book" className="btn-light w-full max-w-[260px] py-4">
                Book Now
              </Link>
              <Link
                href={MAIN_HOME_PATH}
                className="inline-flex w-full max-w-[260px] items-center justify-center rounded-[2px] border-2 border-white py-4 font-bold text-white transition-colors hover:bg-white hover:text-forest"
              >
                Go To Main Site
              </Link>
            </div>
          </Reveal>
          <div className="mt-12">
            <StudioInfoCards showCta={false} />
          </div>
        </div>
        <Wave flip className="-mt-px h-16 text-forest sm:h-24" />
      </section>
    </>
  );
}
