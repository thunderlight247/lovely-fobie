import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms & Conditions | Lovely Fobie Glam & Health Consult",
  description: "The terms for booking, deposits, consultations, products, guides and use of the Lovely Fobie website.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions" intro="The simple rules for booking with us, buying from us and using this website.">
      {() => (
        <>
          <h2>About these terms</h2>
          <p>
            These terms apply when you use this website, book a service, buy a product or pay for an online consultation with Lovely Fobie
            Glam &amp; Health Consult. By ticking the box at checkout you agree to them. Agreements made online are valid under Ghana&apos;s{" "}
            <strong>Electronic Transactions Act, 2008 (Act 772)</strong>.
          </p>

          <h2>Bookings and deposits</h2>
          <ul>
            <li>Appointments are booked on this website. A 50% deposit of the service&apos;s starting price secures your slot.</li>
            <li>The online hair consultation is paid in full when you book.</li>
            <li>Your booking is confirmed once the payment goes through, and we send you a confirmation.</li>
            <li>
              Prices shown are starting prices. The final price can depend on your hair length, thickness or the style you choose; we will
              tell you before we start. The balance is paid at the studio.
            </li>
            <li>
              <strong>Payment fee:</strong> Paystack adds a small processing fee (1.95%) to your payment. This fee goes to Paystack; it is
              not part of our price.
            </li>
            <li>Please arrive on time. If you are more than 30 minutes late, we may need to move your appointment.</li>
            <li>Please come with your hair unbraided and partly detangled. Detangling beyond 30 minutes costs GHS 10 for every extra 30 minutes.</li>
          </ul>

          <h2>Moving or cancelling</h2>
          <p>
            Deposits are not refunded, but you can move your booking to a new date if you tell us at least 24 hours before your appointment.
            Full details are in our <a href="/refunds">Refund Policy</a>.
          </p>

          <h2>Your health and safety</h2>
          <ul>
            <li>
              Please tell us about allergies, scalp or skin conditions, medicines, pregnancy or recent treatments before your service. We may
              recommend a patch test or decide a treatment is not suitable.
            </li>
            <li>
              Our consultations and treatments are hair, skin and beauty care. They are not a medical diagnosis or treatment. For a medical
              condition, please see a doctor or dermatologist.
            </li>
            <li>Results differ from person to person. Photos on this website show past results, not a promise of the same result.</li>
          </ul>

          <h2>Products</h2>
          <ul>
            <li>Products bought online are collected at the studio, or delivery can be arranged with the front desk.</li>
            <li>We sell genuine products from trusted suppliers. Brand names and product photos belong to their owners.</li>
            <li>
              Returns and exchanges are explained in our <a href="/refunds">Refund Policy</a>.
            </li>
          </ul>

          <h2>Hair guides and consultation links</h2>
          <p>
            Guides and consultation links we send you are for your personal use. Please do not share, copy or resell them. We may switch a
            link off if it is shared.
          </p>

          <h2>Referral stars</h2>
          <p>
            You earn one star for each different friend who names you when they book and then completes their visit. Ten stars earn a free
            Aphogee Protein treatment. Stars have no cash value and cannot be exchanged. We may change or end the programme, but we will honour
            rewards already earned.
          </p>

          <h2>Website content and photos</h2>
          <p>
            The text, logo and photos of our work on this website belong to Lovely Fobie Glam &amp; Health Consult or are used with
            permission. Please do not copy them without asking. Product photos and brand names belong to their owners and are shown only to
            identify the products. Client reviews are shown with the reviewer&apos;s public Google name, word for word. If you believe
            something on this site uses your work without permission, contact us and we will look into it and remove it if needed.
          </p>

          <h2>Our responsibility</h2>
          <p>
            We take care to provide every service with skill and care. As far as Ghanaian law allows, our responsibility for any problem with
            a booking is limited to the amount you paid for it. Nothing in these terms takes away your rights under the law.
          </p>

          <h2>Law</h2>
          <p>
            These terms are governed by the laws of the Republic of Ghana. If we cannot settle a disagreement by talking to each other first,
            the courts of Ghana will decide it.
          </p>
        </>
      )}
    </LegalPage>
  );
}
