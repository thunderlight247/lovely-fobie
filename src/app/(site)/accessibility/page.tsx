import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { whatsappHref } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Accessibility | Lovely Fobie Glam & Health Consult",
  description: "How we make the Lovely Fobie website easy to use for everyone, and how to get help booking another way.",
};

export default function AccessibilityPage() {
  return (
    <LegalPage title="Accessibility" intro="We want everyone to be able to find information, book and pay on this website.">
      {(contact) => (
        <>
          <h2>What we aim for</h2>
          <p>
            We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. The website is built to:
          </p>
          <ul>
            <li>work with a keyboard alone, with a clear outline showing where you are;</li>
            <li>work with screen readers, with descriptions on photos and labels on every form field;</li>
            <li>stay readable when text is enlarged up to 200%, and on small phones;</li>
            <li>use colours with good contrast;</li>
            <li>reduce movement and animation if your device is set to &quot;reduce motion&quot;;</li>
            <li>ask one question at a time when you book, with large buttons that are easy to tap.</li>
          </ul>

          <h2>Known limits</h2>
          <ul>
            <li>The &quot;How to book&quot; video has no captions yet; every step in it is also written out on the same page.</li>
            <li>Some downloadable hair guides may not be fully readable by screen readers. Ask us and we will help.</li>
          </ul>

          <h2>Need help booking?</h2>
          <p>
            If anything on the website is hard to use, call us on {contact.phoneDisplay} or{" "}
            <a href={whatsappHref(contact, "Hello Lovely Fobie, I need help booking.")} target="_blank" rel="noopener noreferrer">
              message us on WhatsApp
            </a>
            . Our front desk can make the booking for you and send you the payment step.
          </p>

          <h2>Tell us about a problem</h2>
          <p>If you find something that does not work for you, please let us know. We aim to reply within 5 working days.</p>
        </>
      )}
    </LegalPage>
  );
}
