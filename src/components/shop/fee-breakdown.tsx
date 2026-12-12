import { chargeFor } from "@/lib/fees";
import { formatGhs } from "@/lib/products";

/** Price + Paystack fee = total, shown before every payment. */
export function FeeBreakdown({ label, base }: { label: string; base: number }) {
  const charge = chargeFor(base);
  return (
    <dl className="space-y-1.5 text-left text-[14px] text-ink/80">
      <div className="flex justify-between gap-3">
        <dt>{label}</dt>
        <dd className="whitespace-nowrap">{formatGhs(base)}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt>Paystack processing fee (1.95%)</dt>
        <dd className="whitespace-nowrap">{formatGhs(charge.feePesewas / 100)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2 font-bold text-ink">
        <dt>Total to pay now</dt>
        <dd className="whitespace-nowrap text-[22px] font-semibold text-forest-deep">{formatGhs(charge.totalPesewas / 100)}</dd>
      </div>
    </dl>
  );
}
