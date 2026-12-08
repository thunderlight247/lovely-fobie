"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { whatsappHref } from "@/lib/site-settings";
import { useSiteSettings } from "@/components/site-settings-provider";
import { formatGhs } from "@/lib/products";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";

type Verified = { reference: string; amount: number; product: string; quantity: number; testMode: boolean };

/** Shown on /products after Paystack redirects back; trusts only the server's verification. */
export function OrderReturn() {
  const { contact } = useSiteSettings();
  const params = useSearchParams();
  const status = params.get("status");
  const reference = params.get("reference");
  const [state, setState] = useState<"idle" | "checking" | "ok" | "failed">("idle");
  const [order, setOrder] = useState<Verified | null>(null);
  const [message, setMessage] = useState("");

  type VerifyResult = {
    verified?: boolean;
    kind?: string;
    reference: string;
    amount: number;
    product: string;
    quantity: number;
    test_mode: boolean;
    status?: string;
    error?: string;
  };

  useEffect(() => {
    if (status !== "order_return" || !reference) return;
    setState("checking");
    const controller = new AbortController();
    fetch(`/api/verify-transaction?reference=${encodeURIComponent(reference)}`, { signal: controller.signal })
      .then((r) => r.json() as Promise<VerifyResult>)
      .then((data) => {
        if (data.verified && data.kind === "product") {
          setOrder({ reference: data.reference, amount: data.amount, product: data.product, quantity: data.quantity, testMode: data.test_mode });
          setState("ok");
        } else {
          setMessage(
            data.status === "abandoned"
              ? "The payment was not completed. You can try again or order on WhatsApp."
              : data.error || "We could not confirm this payment. If you were charged, send your reference to the front desk on WhatsApp.",
          );
          setState("failed");
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setMessage("We could not check your payment right now. Please refresh the page.");
        setState("failed");
      });
    return () => controller.abort();
  }, [status, reference]);

  if (state === "idle") return null;

  if (state === "checking") {
    return <div role="status" className="mx-auto mb-10 max-w-[760px] border-l-4 border-gold bg-mist p-5 text-sm">Checking your payment with Paystack…</div>;
  }

  if (state === "failed") {
    return (
      <div role="alert" className="mx-auto mb-10 max-w-[760px] border border-[#d93333]/30 bg-[#fceeee] p-5 text-sm text-[#a12626]">
        {message}
      </div>
    );
  }

  const o = order!;
  let buyer = "";
  try {
    const saved = JSON.parse(sessionStorage.getItem("lovely_fobie_last_order") || "{}");
    buyer = [saved.name, saved.phone].filter(Boolean).join(", ");
  } catch {
    // no saved details
  }
  const text = `Hello Lovely Fobie! I just paid for ${o.quantity} × ${o.product} (${formatGhs(o.amount)}). Paystack reference: ${o.reference}.${buyer ? ` Name/phone: ${buyer}.` : ""} When can I collect it?`;

  return (
    <div role="status" className="mx-auto mb-10 flex max-w-[760px] gap-3 border-l-4 border-forest bg-mist p-5 text-left">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-white">
        <CheckIcon width={16} height={16} strokeWidth={2.2} />
      </span>
      <div>
        <h2 className="font-serif text-lg text-forest">
          Payment confirmed{o.testMode ? " (test mode)" : ""}: {o.quantity} × {o.product}, {formatGhs(o.amount)}
        </h2>
        <p className="mt-1 text-sm">
          Reference: <strong className="font-mono text-forest">{o.reference}</strong>. A receipt is on its way to your email.
        </p>
        <a
          href={whatsappHref(contact, text)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary mt-4 px-5 py-2.5 text-sm"
        >
          <WhatsAppIcon /> Arrange Pickup Or Delivery
        </a>
      </div>
    </div>
  );
}
