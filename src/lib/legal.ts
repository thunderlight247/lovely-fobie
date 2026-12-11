/* Legal constants shared by the website and the mobile app (synced into the app by its sync:web script). */

export const LEGAL_UPDATED = "11 December 2026";

export const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/refunds", label: "Refund Policy" },
  { href: "/cookies", label: "Cookies" },
  { href: "/accessibility", label: "Accessibility" },
] as const;

/** Shown next to every Paystack amount: the customer pays Paystack's fee on top. */
export const PAYSTACK_FEE_NOTE =
  "Paystack adds a small processing fee (1.95%) when you pay. Your booking or product price stays the same.";
