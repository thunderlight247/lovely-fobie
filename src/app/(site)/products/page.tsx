import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderReturn } from "@/components/shop/order-return";
import { PRODUCTS } from "@/lib/products";
import { PageHeader } from "@/components/ui/page-header";
import { ProductCard } from "@/components/ui/product-card";
import { Reveal } from "@/components/ui/reveal";

export const metadata: Metadata = {
  title: "Products | Lovely Fobie Glam & Health Consult",
  description: "Hair and skin care products available at Lovely Fobie Glam & Health Consult, Ho.",
};

export default function ProductsPage() {
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Products" }]} title="Shop Our Products">
        Moisture and styling essentials chosen by our team. Pay securely online with card or Mobile Money, or order on
        WhatsApp and the front desk will confirm availability.
      </PageHeader>
      <section className="px-6 pb-20 lg:px-10">
        <Suspense fallback={null}>
          <OrderReturn />
        </Suspense>
        <ul className="mx-auto grid max-w-[1220px] grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {PRODUCTS.map((p, i) => (
            <li key={p.slug}>
              <Reveal order={i} className="h-full">
                <ProductCard product={p} />
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
