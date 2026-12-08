import Image from "@/components/ui/image";
import { formatGhs, productOrderUrl, type Product } from "@/lib/products";
import { intlDigits } from "@/lib/site-settings";
import { getCatalog } from "@/lib/server/catalog";
import { BuyNow } from "@/components/shop/buy-now";
import { WhatsAppIcon } from "./icons";

/**
 * Product tile modelled on the reference: photo on a soft grey studio backdrop,
 * centred title, forest price line, and a gold order bar (always visible on
 * mobile, revealed on hover on desktop).
 */
export async function ProductCard({ product, variant = "grid" }: { product: Product; variant?: "grid" | "feature" }) {
  const { contact } = (await getCatalog()).settings;
  const order = productOrderUrl(product, intlDigits(contact.whatsapp));
  const feature = variant === "feature";

  return (
    <article className={`group relative flex h-full flex-col bg-white text-center text-ink ${feature ? "p-5 shadow-[0_10px_30px_rgb(0_0_0/0.12)]" : ""}`}>
      <a
        href={order}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block aspect-square overflow-hidden bg-mist shadow-[0_3px_12px_rgb(61_90_77/0.12)]"
        aria-label={`Order ${product.name} on WhatsApp`}
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes={feature ? "(min-width:1024px) 330px, 90vw" : "(min-width:1024px) 280px, 45vw"}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gold py-2.5 text-[14px] font-semibold text-gold-ink transition-all duration-300 lg:translate-y-full lg:group-hover:translate-y-0">
          <WhatsAppIcon width={16} height={16} /> {feature ? "Order On WhatsApp" : "Order Now"}
        </span>
      </a>
      <div className={`flex flex-1 flex-col items-center ${feature ? "pt-5" : "px-1 pt-3"}`}>
        <h3 className={`font-sans leading-[22px] tracking-[0.02em] ${feature ? "text-[19px]" : "text-[16px]"}`}>
          <a href={order} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-ink-soft">
            {product.name}
          </a>
        </h3>
        <p className={`mt-2 leading-snug text-ink/75 ${feature ? "text-[15px]" : "line-clamp-3 text-[13px]"}`}>{product.description}</p>
        <p className="mt-auto pt-2 text-[15px] font-semibold text-forest">
          {product.price === undefined ? "Price on request" : formatGhs(product.price)}
        </p>
        {product.inStock === false ? (
          <p className="mt-2 rounded-[3px] bg-tint px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-ink/75">
            Out of stock · ask on WhatsApp
          </p>
        ) : (
          product.price !== undefined && <BuyNow product={product} className="mt-3" />
        )}
      </div>
    </article>
  );
}
