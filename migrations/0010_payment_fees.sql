-- Paystack's fee is added to what the customer pays (see src/lib/fees.ts).
--   amount_pesewas = our price; charge_pesewas = price + fee, what Paystack must report;
--   paid_pesewas   = our revenue once paid (the price, without the fee).
-- NULL on payments started before this change: those were charged amount_pesewas.
ALTER TABLE payments ADD COLUMN charge_pesewas INTEGER;
