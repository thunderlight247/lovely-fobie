import type { Metadata } from "next";
import Link from "next/link";
import Image from "@/components/ui/image";
import { Reveal } from "@/components/ui/reveal";
import { Wave } from "@/components/ui/decor";
import { ProductCard } from "@/components/ui/product-card";
import { ReviewsBand } from "@/components/home/reviews-band";
import { AboutUs } from "@/components/showcase/about-us";
import { ShowcaseGallery, type ShowcaseShot } from "@/components/showcase/showcase-gallery";
import { SITE_IMAGE_SLOTS } from "@/lib/image-slots";
import { MAIN_HOME_PATH } from "@/lib/paths";
import { pagePhoto } from "@/lib/seo";
import { getCatalog } from "@/lib/server/catalog";
import { getGallery } from "@/lib/server/photo-library";

/**
 * The showcase: the front door of the site at "/". Photos, how booking
 * works, a few services and products, and reviews, with a clear way on to
 * the main homepage (/home). Everything but the photo shoot comes from what
 * the Studio Desk already holds, so it stays current by itself. No videos in
 * this first version (Light's wish, 17 Dec 2026).
 */

/** Studio photo shoot Light added for this page (public/images/showcase). */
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
  const [{ pillars, treatments, products, images }, { categories, photos }] = await Promise.all([getCatalog(), getGallery()]);

  // Photo wall: the photo shoot, then the Our Work photos from the Studio Desk
  // (by their category), then the studio photos from the main homepage.
  const categoryName = (id: number | null) => categories.find((c) => c.id === id)?.name;
  const shots: ShowcaseShot[] = [
    ...SHOOT.slice(1).map((p, i) => ({ key: `shoot-${i + 2}`, ...p, group: "Photo Shoot" })),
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
  const areas = pillars.filter((p) => treatments.some((t) => t.category === p.id));
  const featured = products.filter((p) => p.featured);
  const highlightProducts = (featured.length >= 4 ? featured : [...featured, ...products.filter((p) => !p.featured)]).slice(0, 4);

  return (
    <>
      {/* Opening photo with the two ways in. Phone: photo on top, words
          below it so they never cover the face. Wider screens: words over
          the landscape photo. */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <div className="relative aspect-[4/5] max-h-[72svh] w-full md:hidden">
          <Image src={SHOOT[1].src} alt={SHOOT[1].alt} fill priority sizes="100vw" className="object-cover object-[50%_15%]" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
        </div>
        <Image
          src={SHOOT[0].src}
          alt={SHOOT[0].alt}
          fill
          sizes="100vw"
          className="-z-10 hidden object-cover object-[60%_30%] md:block"
        />
        <div aria-hidden className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-ink/85 via-ink/45 to-transparent md:block" />
        <div className="relative mx-auto -mt-10 max-w-[1300px] px-6 pb-12 md:mt-0 md:flex md:min-h-[640px] md:items-center md:px-10 md:py-16">
          <Reveal stagger className="max-w-[560px]">
            <p className="text-[13px] font-bold uppercase tracking-[0.18em] text-gold">Dave Junction, Ho</p>
            <h1 className="mt-3 text-[44px] leading-[1.05] sm:text-[56px] lg:text-[66px]">Where Health Meets Glamour</h1>
            <p className="mt-5 max-w-[480px] text-[17px] leading-[26px] text-white/90 sm:text-[18px]">
              Natural hair care, makeup, bridal glam and PharmD-led skincare. Take a look around, then book your visit or go on to our main
              site.
            </p>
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

      {/* Photo wall */}
      <section id="our-work" className="scroll-mt-20 bg-mist px-4 pb-16 pt-14 sm:px-6 lg:px-10">
        <Reveal stagger className="mx-auto mb-8 max-w-[760px] text-center">
          <p className="eyebrow text-forest">Our Work</p>
          <h2 className="section-title mt-2">Looks We Love</h2>
          <p className="mt-4 text-[17px] leading-[26px]">From our latest photo shoot and the studio floor at Dave Junction.</p>
        </Reveal>
        <ShowcaseGallery shots={shots} />
        <div className="mt-8 text-center">
          <Link href="/gallery" className="btn-light inline-flex border border-forest/30 px-8 py-3.5">
            See All Our Work
          </Link>
        </div>
      </section>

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

      {/* Service areas */}
      {areas.length > 0 && (
        <section className="relative bg-white">
          <Wave className="-mb-px h-16 text-forest sm:h-24" />
          <div className="bg-forest px-6 pb-16 pt-4 text-white lg:px-10">
            <Reveal stagger className="mx-auto max-w-[760px] text-center">
              <p className="eyebrow text-gold">What We Do</p>
              <h2 className="section-title mt-2 text-white">Our Services</h2>
            </Reveal>
            <ul className="mx-auto mt-10 grid max-w-[1200px] grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {areas.map((p, i) => (
                <li key={p.id}>
                  <Reveal order={i % 3} className="h-full">
                    <Link href={`/services/${p.id}`} className="group relative block aspect-[3/4] overflow-hidden rounded-[4px]">
                      <Image src={p.images[1]} alt="" fill sizes="(min-width:1024px) 240px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
                      <span className="absolute inset-x-0 bottom-0 p-4">
                        <span className="block font-serif text-[20px] leading-tight sm:text-[22px]">{p.title}</span>
                        <span className="mt-1 block text-[13px] text-white/85">{p.subtitle}</span>
                      </span>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
            <div className="mt-10 text-center">
              <Link href="/pricing" className="btn-light inline-flex px-8 py-3.5">
                See Every Service And Price
              </Link>
            </div>
          </div>
          <Wave flip className="-mt-px h-16 text-forest sm:h-24" />
        </section>
      )}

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

      <AboutUs />

      <ReviewsBand />

      {/* Closing: the same two ways on */}
      <section className="bg-mist px-6 pb-20 pt-6 lg:px-10">
        <Reveal className="mx-auto grid max-w-[1100px] items-center gap-8 overflow-hidden rounded-[6px] bg-white shadow-[0_8px_24px_rgb(0_0_0/0.08)] md:grid-cols-[1fr_1.1fr]">
          <div className="relative aspect-[4/5] md:aspect-auto md:h-full md:min-h-[420px]">
            <Image src={SHOOT[7].src} alt={SHOOT[7].alt} fill sizes="(min-width:768px) 520px, 100vw" className="object-cover object-top" />
          </div>
          <div className="px-6 pb-10 text-center md:py-10 md:pr-10">
            <h2 className="section-title">Ready For Your Glow-Up?</h2>
            <p className="mx-auto mt-4 max-w-[420px] text-[17px] leading-[26px]">
              Book your visit now, or head to our main site for the shop, prices, hair care guides and studio policies.
            </p>
            <div className="mt-7 flex flex-col items-center gap-3">
              <Link href="/book" className="btn-primary w-full max-w-[300px] py-4">
                Book Now
              </Link>
              <Link href={MAIN_HOME_PATH} className="btn-light w-full max-w-[300px] border border-forest/30 py-4">
                Go To Main Site
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
