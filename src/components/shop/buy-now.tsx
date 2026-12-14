"use client";

import { ConsentBox, LegalLink, PAYSTACK_FEE_NOTE } from "@/components/legal/consent";
import { FeeBreakdown } from "@/components/shop/fee-breakdown";
import { chargeFor } from "@/lib/fees";
import { useRef, useState } from "react";
import { MAX_ORDER_QUANTITY, formatGhs, type Product } from "@/lib/products";
import { CloseIcon } from "@/components/ui/icons";
import { discountPesewas, promoDate } from "@/lib/promo";

const fieldClass =
  "w-full rounded-[4px] border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink/40 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest";
const labelClass = "mb-1 block text-left text-[12px] font-bold uppercase tracking-[0.06em] text-ink";

/**
 * "Buy Now" for a priced product: a small checkout dialog that hands off to
 * Paystack. The server sets the amount; the total shown here is a preview.
 */
export function BuyNow({
  product,
  className = "",
  promo = null,
}: {
  product: Product;
  className?: string;
  /** Promotion running today (decided by the server, which also charges it) */
  promo?: { name: string; percent: number; deliveryFrom: string | null } | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (product.price === undefined) return null;
  const fullTotal = product.price * quantity;
  const total = promo ? discountPesewas(Math.round(product.price * 100) * quantity, promo.percent) / 100 : fullTotal;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/initialize-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consent: agreed,
          kind: "product",
          product: product.slug,
          quantity,
          email: form.get("email"),
          details: { fullName: form.get("fullName"), phone: form.get("phone"), orderNotes: form.get("orderNotes") },
        }),
      });
      const data = (await res.json()) as { authorization_url?: string; error?: string };
      if (!res.ok || !data.authorization_url) throw new Error(data.error || "Could not start the checkout.");
      sessionStorage.setItem(
        "lovely_fobie_last_order",
        JSON.stringify({ name: form.get("fullName"), phone: form.get("phone") }),
      );
      window.location.assign(data.authorization_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the checkout.");
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={`btn-primary w-full py-2.5 text-[14px] ${className}`}
      >
        Buy Now
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={`buy-${product.slug}`}
        className="m-auto w-[min(440px,calc(100vw-2rem))] rounded-[6px] p-0 text-ink shadow-2xl backdrop:bg-[#0f3b27]/60"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <form onSubmit={submit} className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="text-left">
              <p className="eyebrow">Checkout</p>
              <h2 id={`buy-${product.slug}`} className="mt-1 text-[24px] leading-tight">
                {product.name}
              </h2>
            </div>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close checkout" className="p-1 text-ink/60 hover:text-ink">
              <CloseIcon width={20} height={20} />
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 bg-mist px-4 py-3">
            <label htmlFor={`qty-${product.slug}`} className="text-sm font-semibold">
              Quantity
            </label>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="h-8 w-8 rounded-full border border-line bg-white font-bold">
                −
              </button>
              <input
                id={`qty-${product.slug}`}
                type="number"
                min={1}
                max={MAX_ORDER_QUANTITY}
                value={quantity}
                onChange={(e) => setQuantity(Math.min(MAX_ORDER_QUANTITY, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))}
                className="w-12 rounded-[4px] border border-line bg-white py-1 text-center font-semibold"
              />
              <button type="button" onClick={() => setQuantity((q) => Math.min(MAX_ORDER_QUANTITY, q + 1))} aria-label="Increase quantity" className="h-8 w-8 rounded-full border border-line bg-white font-bold">
                +
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor={`name-${product.slug}`} className={labelClass}>Full name</label>
              <input id={`name-${product.slug}`} name="fullName" required autoComplete="name" className={fieldClass} placeholder="e.g. Ama Mensah" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`phone-${product.slug}`} className={labelClass}>Phone</label>
                <input id={`phone-${product.slug}`} name="phone" type="tel" required autoComplete="tel" className={fieldClass} placeholder="024 123 4567" />
              </div>
              <div>
                <label htmlFor={`email-${product.slug}`} className={labelClass}>Email (receipt)</label>
                <input id={`email-${product.slug}`} name="email" type="email" required autoComplete="email" className={fieldClass} placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <label htmlFor={`notes-${product.slug}`} className={labelClass}>Pickup or delivery notes</label>
              <input id={`notes-${product.slug}`} name="orderNotes" maxLength={200} className={fieldClass} placeholder="e.g. I'll pick up at the studio on Friday" />
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-[4px] bg-[#fceeee] px-3 py-2 text-left text-sm text-[#a12626]">
              {error}
            </p>
          )}

          <div className="mt-5">
            <ConsentBox id={`consent-${product.slug}`} checked={agreed} onChange={setAgreed}>
              I agree to the <LegalLink href="/terms">Terms</LegalLink>, <LegalLink href="/privacy">Privacy Policy</LegalLink> and{" "}
              <LegalLink href="/refunds">Refund Policy</LegalLink>.
            </ConsentBox>
          </div>
          <div className="mt-4 rounded-[4px] bg-mist px-4 py-3">
            {promo && (
              <p className="mb-2 rounded-[4px] bg-gold/25 px-3 py-2 text-left text-[13px] font-semibold leading-snug text-gold-ink">
                🎂 {promo.name}: {promo.percent}% off ({formatGhs(fullTotal)} → {formatGhs(total)}).
                {promo.deliveryFrom && ` Promo orders are delivered or ready for pickup from ${promoDate(promo.deliveryFrom, true)}.`}
              </p>
            )}
            <FeeBreakdown
              label={`${quantity > 1 ? `${quantity} × ${formatGhs(product.price)}` : "Price"}${promo ? ` − ${promo.percent}%` : ""}`}
              base={total}
            />
            <p className="mt-2 text-[12px] text-ink/65">ⓘ {PAYSTACK_FEE_NOTE}</p>
          </div>
          <button
            type="submit"
            disabled={busy || !agreed}
            aria-busy={busy || undefined}
            data-state={error ? "error" : undefined}
            className="btn-primary mt-4 w-full py-3 text-[16px]"
          >
            {busy ? "Connecting to Paystack…" : `Pay ${formatGhs(chargeFor(total).totalPesewas / 100)} with Paystack`}
          </button>
          <p className="mt-3 text-center text-xs text-ink/60">
            Card or Mobile Money.{" "}
            {promo?.deliveryFrom
              ? `Delivery or pickup from ${promoDate(promo.deliveryFrom, true)}; the front desk will contact you to arrange it.`
              : "Collect at the studio or arrange delivery with the front desk."}
          </p>
        </form>
      </dialog>
    </>
  );
}
