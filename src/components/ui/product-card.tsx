import Image from "@/components/ui/image";
import { formatGhs, type Product } from "@/lib/products";
import { ProductPhotos } from "@/components/ui/product-photos";
import { BuyNow } from "@/components/shop/buy-now";
import { activePromo, discountPesewas } from "@/lib/promo";

/**
 * Product tile modelled on the reference: photo on a soft grey studio backdrop,
 * centred title, forest price line and the Buy Now button (Paystack).
 */
export function ProductCard({ product, variant = "grid" }: { product: Product; variant?: "grid" | "feature" }) {
  const feature = variant === "feature";
  const sizes = feature ? "(min-width:1024px) 330px, 90vw" : "(min-width:1024px) 280px, 45vw";
  // Rendered per request: the same rule the checkout charges by.
  const promo = activePromo();
  const off = promo?.productPercent ?? 0;
  const promoPrice = product.price !== undefined && off ? discountPesewas(Math.round(product.price * 100), off) / 100 : null;

  return (
    <article className={`group relative flex h-full flex-col bg-white text-center text-ink ${feature ? "p-5 shadow-[0_10px_30px_rgb(0_0_0/0.12)]" : ""}`}>
      <div className="relative block aspect-square overflow-hidden bg-mist shadow-[0_3px_12px_rgb(61_90_77/0.12)]">
        {product.morePhotos?.length ? (
          <ProductPhotos
            name={product.name}
            photos={[{ src: product.image, alt: product.name }, ...product.morePhotos]}
            sizes={sizes}
          />
        ) : (
          <Image src={product.image} alt={product.name} fill sizes={sizes} className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        )}
      </div>
      <div className={`flex flex-1 flex-col items-center ${feature ? "pt-5" : "px-1 pt-3"}`}>
        <h3 className={`font-sans leading-[22px] tracking-[0.02em] ${feature ? "text-[19px]" : "text-[16px]"}`}>
          {product.name}
        </h3>
        <p className={`mt-2 leading-snug text-ink/75 ${feature ? "text-[15px]" : "line-clamp-3 text-[13px]"}`}>{product.description}</p>
        <p className="mt-auto pt-2 text-[15px] font-semibold text-forest">
          {product.price === undefined ? (
            "Available soon online"
          ) : promoPrice !== null ? (
            <>
              <s className="mr-1.5 font-normal text-ink/45">{formatGhs(product.price)}</s>
              {formatGhs(promoPrice)}
              <span className="ml-1.5 rounded-[3px] bg-gold px-1.5 py-0.5 text-[11px] font-bold uppercase text-gold-ink">{off}% off</span>
            </>
          ) : (
            formatGhs(product.price)
          )}
        </p>
        {product.inStock === false ? (
          <p className="mt-2 rounded-[3px] bg-tint px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-ink/75">
            Out of stock
          </p>
        ) : (
          product.price !== undefined && (
            <BuyNow
              product={product}
              className="mt-3"
              promo={promo && off ? { name: promo.name, percent: off, deliveryFrom: promo.productDeliveryFrom ?? null } : null}
            />
          )
        )}
      </div>
    </article>
  );
}
