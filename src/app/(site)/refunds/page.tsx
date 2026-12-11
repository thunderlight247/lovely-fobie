import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Refund Policy | Lovely Fobie Glam & Health Consult",
  description: "Deposits can be moved to a new date with 24 hours' notice but are not refunded. Product returns and payment problems explained.",
};

export default function RefundsPage() {
  return (
    <LegalPage title="Refund Policy" intro="What happens to your deposit if your plans change, and how product returns work.">
      {() => (
        <>
          <h2>Booking deposits and consultation fees</h2>
          <ul>
            <li>
              <strong>Deposits are not refunded.</strong> This includes the 50% booking deposit and the online consultation fee.
            </li>
            <li>
              <strong>You can move your booking</strong> to a new date if you tell us at least <strong>24 hours</strong> before your
              appointment, by phone or WhatsApp. Your deposit moves with the booking.
            </li>
            <li>If you cancel with less than 24 hours&apos; notice, or do not come, the deposit is kept.</li>
            <li>If you arrive more than 30 minutes late, we may move your appointment; your deposit moves with it.</li>
          </ul>

          <h2>If we cancel</h2>
          <p>
            If we have to cancel or cannot provide your service, you choose: a new date, or a full refund of the deposit you paid to us.
            Refunds go back to the card or Mobile Money account you paid with, usually within 10 working days. Paystack&apos;s processing fee
            is charged by Paystack and may not be returned by them.
          </p>

          <h2>Products</h2>
          <ul>
            <li>
              If a product is faulty, damaged or not what you ordered, tell us within <strong>3 days</strong> of collecting it or receiving
              it. We will replace it or refund you.
            </li>
            <li>For hygiene reasons we cannot take back opened or used beauty and hair products unless they are faulty.</li>
          </ul>

          <h2>Payment problems</h2>
          <p>
            If you were charged twice or charged for a booking that was not made, contact us with your payment reference (it is in your
            Paystack receipt or confirmation message) and we will refund the extra payment.
          </p>
        </>
      )}
    </LegalPage>
  );
}
