import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Lovely Fobie Glam & Health Consult",
  description: "How Lovely Fobie collects, uses and protects your personal information under Ghana's Data Protection Act, 2012 (Act 843).",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="What we collect when you book, buy or ask for a consultation, why we need it, and the choices you have."
    >
      {() => (
        <>
          <h2>Who we are</h2>
          <p>
            Lovely Fobie Glam &amp; Health Consult (&quot;we&quot;, &quot;us&quot;), in partnership with Xupreme Skincare and Beauty Services, runs
            this website and the salon in Ho, Ghana. We are responsible for your personal information and handle it in line with the{" "}
            <strong>Data Protection Act, 2012 (Act 843)</strong> of Ghana.
          </p>

          <h2>What we collect</h2>
          <ul>
            <li>
              <strong>Booking details:</strong> your name, phone number, email (optional), the service, date and time, and your answers about
              your hair, skin or occasion.
            </li>
            <li>
              <strong>Consultation form:</strong> if you book an online consultation, your answers may include health information (for
              example allergies, scalp or skin conditions, medicines, pregnancy). We ask for your clear consent before you send it.
            </li>
            <li>
              <strong>Referrals:</strong> if you tell us a friend referred you, their name and phone number, so they can earn referral stars.
            </li>
            <li>
              <strong>Payments:</strong> the amount, payment reference and whether it went through. Paystack handles your card or Mobile
              Money details; we never see or store them.
            </li>
            <li>
              <strong>Waiting list:</strong> your name, phone and the days and times that suit you.
            </li>
            <li>
              <strong>Security information:</strong> a scrambled (hashed) version of your internet address, used only to stop abuse such as
              fake bookings. We cannot read your real address from it.
            </li>
          </ul>

          <h2>Why we use it</h2>
          <ul>
            <li>To take, confirm, remind you about, move and complete your booking or order (this is needed to provide the service).</li>
            <li>To prepare and give your consultation, and to send you the hair guides you paid for (with your consent).</li>
            <li>To text you if a slot opens up, when you join the waiting list (with your consent).</li>
            <li>To keep business, payment and tax records required by Ghanaian law.</li>
            <li>To keep the website safe and prevent fraud.</li>
          </ul>
          <p>We do not sell your information, and we do not send you advertising messages unless you ask us to.</p>

          <h2>Messages we send</h2>
          <p>
            For each booking we send up to three messages by SMS and/or email: a confirmation, a reminder about an hour before, and a thank-you
            after your visit with a link to book again or leave a review. Waiting-list messages are only sent if you joined the list.
          </p>

          <h2>Who we share it with</h2>
          <p>Only with trusted service providers who help us run the salon, and only what they need:</p>
          <ul>
            <li>
              <strong>Paystack</strong>: takes your payment.
            </li>
            <li>
              <strong>Arkesel</strong>: sends our SMS messages.
            </li>
            <li>
              <strong>Resend</strong>: sends our emails.
            </li>
            <li>
              <strong>Cloudflare</strong>: hosts this website and stores our records and photos securely.
            </li>
          </ul>
          <p>
            Some of these providers store data on servers outside Ghana. We only use providers that protect personal data. We may also
            share information when the law requires it.
          </p>

          <h2>How long we keep it</h2>
          <ul>
            <li>Booking, payment and order records: as long as the law requires for business and tax records.</li>
            <li>Consultation answers: while your consultation and guides are active, then up to two years, unless you ask us to remove them sooner.</li>
            <li>Waiting-list entries: until you book, leave the list, or six months pass.</li>
          </ul>

          <h2>How we protect it</h2>
          <p>
            The website uses encrypted connections (HTTPS). Only our staff can see client records, after signing in with a password and a
            code sent to their email. Staff actions are logged.
          </p>

          <h2>Your rights</h2>
          <p>Under Act 843 you can ask us to:</p>
          <ul>
            <li>show you the information we hold about you;</li>
            <li>correct anything that is wrong;</li>
            <li>delete your information when we no longer need to keep it;</li>
            <li>stop using it for a purpose you object to, or withdraw your consent (for example to leave the waiting list).</li>
          </ul>
          <p>
            Contact us using the details below and we will reply within 21 days. If you are not happy with our answer, you can complain to the{" "}
            <a href="https://www.dataprotection.org.gh" target="_blank" rel="noopener noreferrer">
              Data Protection Commission of Ghana
            </a>
            .
          </p>

          <h2>Children</h2>
          <p>Clients under 18 should be booked by a parent or guardian, who gives the information on their behalf.</p>

          <h2>Cookies</h2>
          <p>
            We only use the small number of cookies and browser storage needed for the website to work. See our <a href="/cookies">Cookies</a>{" "}
            page.
          </p>

          <h2>Changes</h2>
          <p>If we change this policy, we will update it here and change the date at the top.</p>
        </>
      )}
    </LegalPage>
  );
}
