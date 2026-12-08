import Image from "@/components/ui/image";
import Link from "next/link";
import type { Product } from "@/lib/products";
import { Wave, WordTexture } from "@/components/ui/decor";
import { ProductCard } from "@/components/ui/product-card";
import { Reveal } from "@/components/ui/reveal";
import { siteImage } from "@/lib/server/catalog";

/**
 * Reference "sticky scrolling banner": headline + cut-out portrait stay pinned
 * while a column of product cards scrolls past on the right.
 */
export async function BestSellersBand({ products }: { products: readonly Product[] }) {
  const portrait = await siteImage("home-bestsellers");
  return (
    <section className="relative bg-forest text-white">
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[1fr_370px] lg:pr-[50px]">
        {/* Pinned side */}
        <div className="relative lg:sticky lg:top-0 lg:h-screen lg:max-h-[900px]">
          <WordTexture rows={8} className="drift-x absolute inset-x-0 bottom-0 hidden h-[52%] text-white/[0.16] lg:block" />
          <Reveal stagger className="relative z-10 mx-auto max-w-[600px] px-6 pb-10 pt-12 text-center lg:absolute lg:left-[7%] lg:top-[130px] lg:w-[42%] lg:p-0">
            <h2 className="text-[38px] leading-tight sm:text-[44px] lg:text-[52px] lg:leading-[60px]">Our Best Sellers</h2>
            <p className="mx-auto mt-5 max-w-[580px] text-[17px] leading-[26px] text-white/95 sm:text-[18px]">
              The moisture heroes our clients reorder most. They hydrate, soften and define, so your hair feels
              stronger and easier to manage between studio visits.
            </p>
            <Link href="/products" className="btn-light mt-6 w-full max-w-[300px] py-[15px] text-[17px] tracking-[0.03em]">
              Shop Our Products
            </Link>
          </Reveal>
          <Reveal variant="right" className="pointer-events-none absolute inset-0 hidden lg:block">
          <Image
            src={portrait.src}
            alt={portrait.alt}
            width={portrait.width ?? 1243}
            height={portrait.height ?? 1100}
            sizes="(min-width:1024px) 640px, 0px"
            className="pointer-events-none absolute bottom-0 right-[-12%] hidden h-[62%] w-auto max-w-none lg:block"
          />
          </Reveal>
        </div>

        {/* Scrolling product column */}
        <ul className="relative z-10 space-y-10 px-6 pb-20 sm:px-16 lg:space-y-[50px] lg:px-0 lg:py-[150px]">
          {products.filter((p) => p.featured).map((p, i) => (
            <li key={p.slug}>
              <Reveal order={i % 2}>
                <ProductCard product={p} variant="feature" />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
      <Wave shape="rise" className="relative -mb-px h-[60px] text-white sm:h-[100px] lg:h-[150px]" />
    </section>
  );
}
