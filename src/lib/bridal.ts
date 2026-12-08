/**
 * Detailed bridal makeup pricing, packages, add-ons, and terms
 * transcribed from LFGHC BRIDAL PACKAGE.docx.
 */

export interface BridalTierRow {
  service: string;
  duration?: string;
  regular: string;
  highEnd: string;
}

export interface BridalPackageRow {
  name: string;
  tier: "Regular" | "High End Products";
  included: string;
  price: string;
}

export interface BridalAddonRow {
  service: string;
  price: string;
}

export interface BridalTerm {
  number: number;
  title: string;
  points: readonly string[];
}

export const BRIDAL_TRADITIONAL: readonly BridalTierRow[] = [
  { service: "Bride's Makeup + Lashes", duration: "200 mins", regular: "GHS 650", highEnd: "GHS 2,300" },
  { service: "Bride's Makeup Trial", regular: "GHS 250", highEnd: "GHS 1,000" },
  { service: "Bride's Touch-Up Service", regular: "GHS 220", highEnd: "GHS 600" },
  { service: "Traditional Bridal Makeup + Touch-Up", regular: "GHS 750", highEnd: "GHS 2,700" },
  { service: "Makeup for Mother of the Bride/Groom", regular: "GHS 300", highEnd: "GHS 750" },
  { service: "Makeup for Bridesmaids", regular: "GHS 250 / person", highEnd: "GHS 600 / person" },
];

export const BRIDAL_WHITE_WEDDING: readonly BridalTierRow[] = [
  { service: "Bride's White Wedding Makeup", duration: "200 mins", regular: "GHS 700", highEnd: "GHS 2,500" },
  { service: "Bridal Makeup Trial", regular: "GHS 250", highEnd: "GHS 1,000" },
  { service: "Bride's Makeup + Premium Lashes", regular: "GHS 750", highEnd: "GHS 2,600" },
  { service: "Bridal Touch-Up Service", regular: "GHS 250", highEnd: "GHS 600" },
  { service: "White Wedding Bridal Makeup + Touch-Up", regular: "GHS 850", highEnd: "GHS 2,900" },
  { service: "Makeup for Mother of the Bride/Groom", regular: "GHS 300", highEnd: "GHS 750" },
  { service: "Makeup for Bridesmaids", regular: "GHS 250 / person", highEnd: "GHS 600 / person" },
];

export const BRIDAL_PACKAGES: readonly BridalPackageRow[] = [
  {
    name: "Bridal Makeup Deluxe",
    tier: "Regular",
    included: "Traditional and White wedding makeup (same day)",
    price: "GHS 1,250",
  },
  {
    name: "Bridal Makeup Deluxe",
    tier: "High End Products",
    included: "Traditional and White wedding makeup (same day)",
    price: "GHS 4,000",
  },
  {
    name: "Bridal Luxury",
    tier: "Regular",
    included: "Traditional and White wedding makeup + one trial session",
    price: "GHS 1,500",
  },
  {
    name: "Bridal Luxury",
    tier: "High End Products",
    included: "Traditional and White wedding makeup + one trial session",
    price: "GHS 5,000",
  },
];

export const BRIDAL_PACKAGE_NOTES = [
  "A personalized bridal skin-prep skincare routine will be recommended by our artist prior to the big day.",
  "Refreshing skincare and eyebrow grooming (if needed) are included on the wedding day.",
] as const;

export const BRIDAL_ADDONS: readonly BridalAddonRow[] = [
  { service: "Early Morning Appointment (before 6:00 a.m.)", price: "GHS 150 extra" },
  { service: "Home or Venue Service within Ho", price: "GHS 150 extra" },
  { service: "Travel Outside Ho", price: "Quoted according to distance" },
  { service: "Bridal Makeup Trial at Home (Regular)", price: "From GHS 350" },
  { service: "Bridal Makeup Trial at Home (High End Products)", price: "From GHS 1,300" },
];

export const BRIDAL_TERMS: readonly BridalTerm[] = [
  {
    number: 1,
    title: "Booking & Reservation",
    points: [
      "All bridal makeup appointments must be booked in advance and are subject to availability.",
      "A 50% deposit of the total service fee is required to secure the wedding date.",
      "A booking is considered confirmed only after the deposit has been received and acknowledged.",
      "Clients are encouraged to book at least 2–4 weeks before the wedding.",
    ],
  },
  {
    number: 2,
    title: "Payment Policy",
    points: [
      "The remaining balance must be paid before makeup application begins.",
      "Additional services requested on the wedding day will attract extra charges.",
      "All agreed fees, including travel and early-morning charges, must be settled according to the confirmed booking arrangement.",
    ],
  },
  {
    number: 3,
    title: "Deposits, Cancellations & Refunds",
    points: [
      "Deposits are intended to secure the appointment date and cover advance booking arrangements.",
      "If a client cancels, any refund will be determined by the agreed booking terms, the work already performed, and applicable consumer protection requirements.",
      "Where the makeup artist cancels and cannot provide a suitable replacement, payments received for services not provided will be refunded.",
      "Changes to the wedding date are subject to availability and must be communicated as early as possible.",
    ],
  },
  {
    number: 4,
    title: "Bridal Makeup Trial",
    points: [
      "A makeup trial is recommended 2–4 weeks before the wedding.",
      "Trial sessions are charged separately unless expressly included in the selected package.",
      "Clients should communicate their preferred look and disclose any skin sensitivities before the trial.",
      "Significant changes to an approved look on the wedding day may attract additional charges and may be limited by the available preparation time.",
    ],
  },
  {
    number: 5,
    title: "Client Preparation & Skincare",
    points: [
      "Clients are encouraged to arrive with a clean face and moisturized skin, unless otherwise instructed.",
      "Any known allergies, skin sensitivities, active skin conditions, or reactions to makeup products must be disclosed before application.",
      "Clients should communicate their preferred makeup style, coverage, and finish during consultation.",
      "The makeup artist cannot guarantee identical results to edited photographs or reference images, as individual skin types, facial features, lighting, and product compatibility vary.",
    ],
  },
  {
    number: 6,
    title: "Timing & Punctuality",
    points: [
      "Clients must adhere to the agreed appointment schedule.",
      "Delays caused by the client may affect the time available for makeup application and other scheduled appointments.",
      "Where delays require additional working time, an extra charge may apply if agreed in advance.",
      "The makeup artist reserves the right to adjust or decline additional requests that would compromise other confirmed appointments.",
    ],
  },
  {
    number: 7,
    title: "Travel & Venue Services",
    points: [
      "Home, hotel, and wedding venue services must be arranged in advance.",
      "Travel fees, accommodation costs, parking fees, or other applicable expenses will be communicated before booking confirmation.",
      "Clients must ensure that the makeup artist has safe and timely access to the agreed venue.",
      "Early-morning appointments and services outside Ho may attract additional charges.",
    ],
  },
  {
    number: 8,
    title: "Bridal Party Bookings",
    points: [
      "The number of bridesmaids, family members, and other persons requiring makeup must be confirmed in advance.",
      "Additional persons may be accommodated only where time and resources permit.",
      "Changes to the number of clients may affect the final quotation and preparation schedule.",
      "Clients are responsible for ensuring that everyone is ready at the agreed time.",
    ],
  },
  {
    number: 9,
    title: "Touch-Ups & Makeup Longevity",
    points: [
      "Touch-up services are included only where expressly stated in the selected package.",
      "Additional touch-ups or extended attendance at the wedding venue attract separate charges.",
      "Makeup longevity depends on skin type, weather, perspiration, activities, and aftercare.",
      "Although professional products and appropriate techniques will be used, all-day wear cannot be guaranteed under every condition.",
    ],
  },
  {
    number: 10,
    title: "Hygiene & Client Safety",
    points: [
      "Professional hygiene practices will be observed during makeup application.",
      "Clients must disclose relevant product allergies and sensitivities before services begin.",
      "The makeup artist may decline to apply a product or proceed with a service if doing so presents a reasonable safety concern.",
      "Clients should notify the makeup artist immediately if they experience discomfort or an adverse reaction during application.",
    ],
  },
  {
    number: 11,
    title: "Photography & Social Media",
    points: [
      "Photographs or videos of completed makeup may be taken for professional documentation or promotional purposes.",
      "Client photographs or videos will be published for marketing only with the client's prior consent.",
      "Clients who prefer not to appear on social media should communicate this before the appointment.",
    ],
  },
  {
    number: 12,
    title: "Unforeseen Circumstances",
    points: [
      "In the event of illness, emergencies, severe weather, or other circumstances beyond reasonable control, both parties will communicate promptly to discuss rescheduling or alternative arrangements.",
      "Any refunds or rescheduling arrangements will be handled fairly in accordance with the booking agreement and applicable law.",
    ],
  },
  {
    number: 13,
    title: "Acceptance of Terms",
    points: [
      "Payment of the booking deposit confirms the client's acceptance of these terms and conditions, provided the client has received and agreed to them before payment.",
    ],
  },
];
