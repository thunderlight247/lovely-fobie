import type { Product } from "@/lib/products";
import { Carousel } from "@/components/ui/carousel";
import { ProductCard } from "@/components/ui/product-card";
import { Reveal } from "@/components/ui/reveal";

export function ShopProducts({ products }: { products: readonly Product[] }) {
  return (
    <section id="products" className="scroll-mt-20 bg-white px-6 pb-20 pt-8 lg:px-10">
      <div className="mx-auto max-w-[1220px]">
        <Reveal>
          <h2 className="text-center text-[32px] text-forest-deep sm:text-[36px]">Shop Lovely Fobie Products</h2>
        </Reveal>
        <div className="mt-10 px-0 sm:px-8">
          <Carousel label="Products" slideClassName="w-[46%] sm:w-[31%] lg:w-[calc(25%-18px)]">
            {products.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </Carousel>
        </div>
      </div>
    </section>
  );
}
