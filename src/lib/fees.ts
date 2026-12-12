/**
 * Paystack's fee is paid by the customer: we charge a marked-up total so that,
 * after Paystack takes its 1.95%, we receive the exact base price. Used by the
 * checkout screens (to show the fee) and by the server (to charge and verify
 * it). Client-safe.
 *
 * Keep "pass fees to customers" OFF in the Paystack dashboard, or customers
 * would pay the fee twice.
 */
export const PAYSTACK_FEE_RATE = 0.0195;

export interface Charge {
  /** Our price: what we receive */
  basePesewas: number;
  /** Processing fee added on top */
  feePesewas: number;
  /** What the customer pays and Paystack is asked to charge */
  totalPesewas: number;
}

export function chargeFor(baseAmountGhs: number): Charge {
  const grossAmountGhs = Math.ceil((baseAmountGhs / (1 - PAYSTACK_FEE_RATE)) * 100) / 100;
  const totalPesewas = Math.round(grossAmountGhs * 100);
  const basePesewas = Math.round(baseAmountGhs * 100);
  return { basePesewas, feePesewas: totalPesewas - basePesewas, totalPesewas };
}
