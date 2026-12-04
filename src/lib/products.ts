import { WHATSAPP_NUMBER } from "./site";

/**
 * Placeholder retail products. The photos are temporary stand-ins and will be
 * replaced with Lovely Fobie's own range. Prices are left to the front desk
 * until real pricing is supplied.
 */
export interface Product {
  slug: string;
  name: string;
  note: string;
  image: string;
  price?: string;
}

export const PRODUCTS: readonly Product[] = [
  {
    slug: "moisture-journey-kit",
    name: "Moisture Journey Kit",
    note: "Butter, gel, cream-oil, foam and leave-in milk for a full wash-day routine.",
    image: "/images/lf/product-moisture-kit.jpg",
  },
  {
    slug: "moisture-butter",
    name: "Wrap Me In Softness Moisture Butter",
    note: "Rich whipped butter that seals in moisture on coils and twists.",
    image: "/images/lf/product-moisture-butter.jpg",
  },
  {
    slug: "leave-in-milk",
    name: "Miracle Milk Leave-In",
    note: "Lightweight spray leave-in that softens and detangles between washes.",
    image: "/images/lf/product-leave-in-milk.jpg",
  },
  {
    slug: "butter-and-oil-duo",
    name: "Moisture Butter & Cream-Oil Duo",
    note: "The pair we reach for most: layer cream-oil, then seal with butter.",
    image: "/images/lf/product-butter-oil-duo.jpg",
  },
];

export function productOrderUrl(product: Product): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello Lovely Fobie Glam! I would like to order: ${product.name}. Is it available?`,
  )}`;
}
