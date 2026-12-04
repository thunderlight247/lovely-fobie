import { WHATSAPP_NUMBER } from "./site";

/**
 * Placeholder retail products. The photos are temporary stand-ins and will be
 * replaced with Lovely Fobie's own range. Prices are left to the front desk
 * until real pricing is supplied.
 */
export interface Product {
  slug: string;
  name: string;
  /** One or two sentences: what it is and who it suits. */
  description: string;
  image: string;
  price?: string;
}

export const PRODUCTS: readonly Product[] = [
  {
    slug: "moisture-journey-kit",
    name: "Moisture Journey Kit",
    description:
      "Everything for a complete wash day in one set: leave-in milk, curl foam, gel, cream-oil and a sealing butter. Ideal if you are starting a moisture routine for natural hair.",
    image: "/images/lf/product-moisture-kit.jpg",
  },
  {
    slug: "moisture-butter",
    name: "Wrap Me In Softness Moisture Butter",
    description:
      "A rich whipped butter that seals moisture into coils, twists and braid-outs. Use a small amount on damp hair to keep it soft for days.",
    image: "/images/lf/product-moisture-butter.jpg",
  },
  {
    slug: "leave-in-milk",
    name: "Miracle Milk Leave-In",
    description:
      "A lightweight spray-on leave-in that softens and detangles without weighing hair down. Great for refreshing curls between wash days.",
    image: "/images/lf/product-leave-in-milk.jpg",
  },
  {
    slug: "butter-and-oil-duo",
    name: "Moisture Butter & Cream-Oil Duo",
    description:
      "Our most-used pairing: smooth on the cream-oil for slip and shine, then seal with the butter. Best for thick, dry or high-porosity hair.",
    image: "/images/lf/product-butter-oil-duo.jpg",
  },
];

export function productOrderUrl(product: Product): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello Lovely Fobie Glam! I would like to order: ${product.name}. Is it available?`,
  )}`;
}
