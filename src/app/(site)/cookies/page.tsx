import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Cookies | Lovely Fobie Glam & Health Consult",
  description: "Lovely Fobie uses only the cookies and browser storage needed for the website to work. No advertising or tracking cookies.",
};

export default function CookiesPage() {
  return (
    <LegalPage title="Cookies" intro="We keep this simple: no advertising cookies and no tracking across other websites.">
      {() => (
        <>
          <h2>What we use</h2>
          <ul>
            <li>
              <strong>Booking progress (your browser only):</strong> while you book, your answers are kept in your browser&apos;s session
              storage so nothing is lost if you go to Paystack and back. It is cleared when you close the tab.
            </li>
            <li>
              <strong>Staff sign-in cookies</strong> (<code>lf_admin</code>, <code>lf_2fa</code>): used only on the Studio Desk by our
              staff, to keep them signed in securely.
            </li>
          </ul>
          <p>
            These are strictly necessary for the website to work, so they do not need your consent. We do not use analytics, advertising or
            social-media tracking cookies.
          </p>

          <h2>Other websites</h2>
          <p>
            When you pay, you go to Paystack&apos;s secure checkout, which uses its own cookies under Paystack&apos;s privacy policy. Links to
            WhatsApp, Google, Instagram, Facebook and TikTok take you to those sites, which have their own cookie policies.
          </p>

          <h2>Controlling cookies</h2>
          <p>
            You can block or delete cookies in your browser settings. The public website works without them; only the booking draft may be
            lost if you block browser storage.
          </p>
        </>
      )}
    </LegalPage>
  );
}
