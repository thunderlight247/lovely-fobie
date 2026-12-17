/**
 * Every photo on the public site that the owner can replace from the Studio
 * Desk (/admin/images). Each slot has the original photo shipped with the
 * site; an upload overrides it (see src/lib/server/catalog.ts).
 *
 * Product and service photos are slots too ("product-<slug>", "service-<slug>").
 */
import { PRODUCTS } from "./products";
import { PILLARS, TREATMENTS } from "./site";
import { EBOOKS } from "./ebooks";

export interface ImageSlot {
  id: string;
  group: string;
  label: string;
  /** Original photo (path under /public) */
  src: string;
  /** Default description for screen readers; "" for decorative photos */
  alt: string;
  /** Advice shown next to the upload button */
  hint?: string;
  /** Cut-out portrait drawn over a background: needs a transparent PNG */
  cutout?: boolean;
}

const CUTOUT_HINT = "Use a PNG with a transparent background (a cut-out of the people only).";

export const SITE_IMAGE_SLOTS: readonly ImageSlot[] = [
  // Home page
  { id: "home-hero", group: "Home page", label: "Top banner group photo", src: "/images/lf/hero-group.png", alt: "Four smiling women with healthy natural hair", hint: CUTOUT_HINT, cutout: true },
  { id: "home-bestsellers", group: "Home page", label: "Best sellers band portrait", src: "/images/lf/band-portrait.png", alt: "", hint: `${CUTOUT_HINT} Shown on computers only.`, cutout: true },
  { id: "home-video-cover", group: "Home page", label: "Client video cover (video not shown for now)", src: "/videos/client-story.jpg", alt: "", hint: "Shown before the client video plays. Wide (landscape) photo." },
  { id: "home-treatments-1", group: "Home page", label: "Treatments block, left photo", src: "/images/lf/eb-green-afro.jpg", alt: "", hint: "Portrait (tall) photo." },
  { id: "home-treatments-2", group: "Home page", label: "Treatments block, right photo", src: "/images/lf/eb-twists.jpg", alt: "", hint: "Portrait (tall) photo." },
  { id: "home-booking-whatsapp", group: "Home page", label: "“Book Online In Minutes” card", src: "/images/lf/eb-group-green.jpg", alt: "", hint: "Wide (landscape) photo." },
  { id: "home-booking-deposit", group: "Home page", label: "“Online Hair Consultation” card", src: "/images/lf/eb-celebrate.jpg", alt: "", hint: "Wide (landscape) photo." },
  { id: "home-story", group: "Home page", label: "About Us portrait (shown on the showcase page)", src: "/images/lf/feature-portrait.png", alt: "A client's finished silk press, side profile", hint: CUTOUT_HINT, cutout: true },

  // Gallery ("Inside The Studio")
  { id: "gallery-1", group: "Inside The Studio gallery", label: "Gallery photo 1", src: "/images/lf/client-twists.jpg", alt: "Twist-out finished in the studio", hint: "Portrait (tall) photo." },
  { id: "gallery-2", group: "Inside The Studio gallery", label: "Gallery photo 2", src: "/images/lf/client-waves.jpg", alt: "Client with soft, defined waves and glam makeup", hint: "Portrait (tall) photo." },
  { id: "gallery-3", group: "Inside The Studio gallery", label: "Gallery photo 3", src: "/images/lf/studio-1.jpg", alt: "Silk press with sculpted curls", hint: "Portrait (tall) photo." },
  { id: "gallery-4", group: "Inside The Studio gallery", label: "Gallery photo 4", src: "/images/lf/studio-2.jpg", alt: "Side profile of a finished silk press", hint: "Portrait (tall) photo." },
  { id: "gallery-5", group: "Inside The Studio gallery", label: "Gallery photo 5", src: "/images/lf/eb-afro-portrait.jpg", alt: "Radiant soft glam and defined natural curls", hint: "Portrait (tall) photo." },

  // Hours, policies, price list
  { id: "info-hours", group: "Hours, policies & prices", label: "Studio hours card", src: "/images/lf/strip-hours.jpg", alt: "", hint: "Wide (landscape) photo." },
  { id: "info-policy", group: "Hours, policies & prices", label: "Studio policy card", src: "/images/lf/strip-policy.jpg", alt: "", hint: "Wide (landscape) photo." },
  { id: "pricing-band", group: "Hours, policies & prices", label: "Price list “Ready To Book?” photo", src: "/images/lf/eb-wash-basin.jpg", alt: "A client relaxing during a wash at the basin", hint: "Portrait (tall) photo." },

  // Branding
  { id: "logo", group: "Logo", label: "Round logo (header and footer)", src: "/images/lf/logo-mark.png", alt: "", hint: "Square image; it is shown in a circle." },
];

export function productSlotId(slug: string) {
  return `product-${slug}`;
}
export function serviceSlotId(slug: string) {
  return `service-${slug}`;
}
export function categorySlotId(id: string) {
  return `category-${id}`;
}
export function ebookSlotId(slug: string) {
  return `guide-${slug}`;
}

/** All slots, including one per product, service, service category and guide. */
export function allImageSlots(): ImageSlot[] {
  return [
    ...SITE_IMAGE_SLOTS,
    ...PILLARS.map((p) => ({
      id: categorySlotId(p.id),
      group: "Service categories",
      label: `${p.title} page`,
      src: p.images[1],
      alt: "",
      hint: "Portrait (tall) photo.",
    })),
    ...EBOOKS.map((b) => ({
      id: ebookSlotId(b.slug),
      group: "Hair care guides",
      label: `${b.title} cover`,
      src: b.cover,
      alt: `${b.title} cover`,
      hint: "Portrait cover, like a book.",
    })),
    ...PRODUCTS.map((p) => ({
      id: productSlotId(p.slug),
      group: "Products",
      label: p.name,
      src: p.image,
      alt: p.name,
      hint: "Square photo of the product on a plain background works best.",
    })),
    ...TREATMENTS.map((t) => ({
      id: serviceSlotId(t.slug),
      group: "Services",
      label: t.name,
      src: t.image,
      alt: t.name,
      hint: "Portrait (tall) photo.",
    })),
  ];
}

export function findImageSlot(id: string): ImageSlot | undefined {
  return allImageSlots().find((s) => s.id === id);
}

/** Public URL for a photo stored in R2. */
export function mediaUrl(key: string): string {
  return `/media/${key}`;
}
