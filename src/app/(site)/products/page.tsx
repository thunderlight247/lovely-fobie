import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderReturn } from "@/components/shop/order-return";
import { getCatalog } from "@/lib/server/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { ProductCard } from "@/components/ui/product-card";
import { Reveal } from "@/components/ui/reveal";
import { absoluteUrl, pagePhoto } from "@/lib/seo";
import { MAIN_HOME_PATH } from "@/lib/paths";

export async function generateMetadata(): Promise<Metadata> {
  const { products } = await getCatalog();
  const lead = products.find((p) => p.featured) ?? products[0];
  return {
    title: "Products | Lovely Fobie Glam & Health Consult",
    description: "Hair and skin care products available at Lovely Fobie Glam & Health Consult, Ho.",
    ...pagePhoto(lead?.image, lead?.name ?? "Lovely Fobie products"),
  };
}

export default async function ProductsPage() {
  const { products } = await getCatalog();
  // Product names, photos and prices in a form Google can read. Only priced
  // products are listed, since Google needs a price to show product details.
  const productData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products
      .filter((p) => typeof p.price === "number" && p.price > 0)
      .map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Product",
          name: p.name,
          description: p.description || undefined,
          image: [p.image, ...(p.morePhotos ?? []).map((x) => x.src)].map(absoluteUrl),
          url: absoluteUrl("/products"),
          offers: {
            "@type": "Offer",
            price: p.price!.toFixed(2),
            priceCurrency: "GHS",
            availability: p.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            url: absoluteUrl("/products"),
          },
        },
      })),
  };
  return (
    <>
      {productData.itemListElement.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productData).replace(/</g, "\\u003c") }} />
      )}
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Products" }]} title="Shop Our Products">
        Moisture and styling essentials chosen by our team. Tap Buy Now and pay securely online with card or Mobile
        Money, then collect at the studio or arrange delivery.
      </PageHeader>
      <section className="px-6 pb-20 lg:px-10">
        <Suspense fallback={null}>
          <OrderReturn />
        </Suspense>
        <ul className="mx-auto grid max-w-[1220px] grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {products.map((p, i) => (
            <li key={p.slug} id={`product-${p.slug}`} className="scroll-mt-28">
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
