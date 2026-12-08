export const WHATSAPP_NUMBER = "233240565892";
export const GOOGLE_REVIEW_URL = "https://g.page/r/CfuLHzYBMOdcEBM/review";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hello Lovely Fobie Glam, I would like to book an appointment."
)}`;

export const BUSINESS = {
  name: "Lovely Fobie Glam & Health Consult",
  shortName: "Lovely Fobie Glam",
  partner: "Xupreme Skincare and Beauty Services",
  fullName:
    "Lovely Fobie Glam & Health Consult in Partnership with Xupreme Skincare and Beauty Services",
  address: "Dave Junction, Ho, Volta Region, Ghana",
  phoneDisplay: "+233 24 056 5892",
  phoneTel: "+233240565892",
  phone2Display: "+233 24 698 2508",
  phone2Tel: "+233246982508",
  payment: "Cash or Mobile Money / Appointments Recommended",
  momo: { number: "024 698 2508", name: "Eunice Adomakowah Fobi" },
  social: {
    instagram: { handle: "lfghc25", url: "https://www.instagram.com/lfghc25" },
    facebook: { handle: "lovelyfobie", url: "https://www.facebook.com/lovelyfobie" },
    tiktok: { handle: "lovelyfobie", url: "https://www.tiktok.com/@lovelyfobie" },
  },
} as const;

export const BOOKING_TIMES = ["9:00 AM", "12:00 PM", "3:00 PM"] as const;

export const HAIR_TYPES = ["Natural", "Relaxed", "Locs", "Colored"] as const;
export const HAIR_LENGTHS = ["Short", "Medium", "Long"] as const;

export const SALON_POLICIES = [
  "Please come on time for your scheduled appointment",
  "You can make a deposit before the service to secure your booking",
  "Please unbraid and partially detangle your hair with leave-in conditioner before coming",
  "Detangling beyond 30 minutes attracts GHS 10 for every extra 30 minutes",
  "Late arrivals beyond 30 minutes may be rescheduled",
] as const;

export interface HoursRow {
  day: string;
  hours: string;
  closed: boolean;
}

export const HOURS: readonly HoursRow[] = [
  { day: "Monday", hours: "9:00 AM – 8:00 PM", closed: false },
  { day: "Tuesday", hours: "9:00 AM – 8:00 PM", closed: false },
  { day: "Wednesday", hours: "9:00 AM – 8:00 PM", closed: false },
  { day: "Thursday", hours: "Closed", closed: true },
  { day: "Friday", hours: "9:00 AM – 8:00 PM", closed: false },
  { day: "Saturday", hours: "9:00 AM – 8:00 PM", closed: false },
  { day: "Sunday", hours: "Closed", closed: true },
];

export type PillarId = "hair" | "makeup" | "skin";

export interface Treatment {
  slug: string;
  name: string;
  category: PillarId;
  categoryTitle: string;
  duration: string;
  shortNote: string;
  description: string;
  benefits: readonly string[];
  steps: readonly string[];
  suitableFor: string;
  image: string;
  video?: string;
  priceGuide: string;
  depositAmount: number; // in GHS
}

export interface Pillar {
  id: PillarId;
  title: string;
  subtitle: string;
  blurb: string;
  images: readonly [string, string];
  gradient: string;
  accentColor: string;
  badge: string;
  priceNote: string;
  treatments: readonly Treatment[];
}

export const TREATMENTS: readonly Treatment[] = [
  // Hair Treatments (prices & descriptions from studio service guide)
  {
    slug: "normal-washing",
    name: "Normal Washing",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Affordable, thorough cleaning of hair and scalp",
    description:
      "Created to meet affordability for clients who need a quick, refreshing cleanse of both hair and scalp. Removes surface oil and daily residue while keeping your strands clean and manageable.",
    benefits: [
      "Quick, thorough hair and scalp cleanse",
      "Affordable everyday maintenance option",
      "Refreshes scalp without harsh stripping",
      "Leaves hair clean and ready for styling",
    ],
    steps: [
      "Brief hair and scalp check",
      "Scalp-focused shampoo cleanse",
      "Conditioning rinse and towel dry",
      "Light leave-in moisture seal",
    ],
    suitableFor: "Clients needing a quick, affordable clean between deep treatments.",
    image: "/images/lf/eb-wash-basin.jpg",
    priceGuide: "From GHS 60",
    depositAmount: 30,
  },
  {
    slug: "wash-and-go",
    name: "Deep Conditioning",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Affordable moisture nourishment for strong, healthy hair",
    description:
      "Created to meet affordability while deeply nourishing your hair with the moisture it needs to stay strong, elastic, and healthy. Includes gentle scalp cleansing and sectioned detangling.",
    benefits: [
      "Nourishes dry or coarse strands with lasting moisture",
      "Improves elasticity and helps prevent breakage",
      "Affordable restorative moisture care",
      "Gentle detangling from ends to roots",
    ],
    steps: [
      "Hair and scalp assessment",
      "Gentle cleansing shampoo",
      "Deep conditioning moisture infusion",
      "Rinse, leave-in and moisture seal",
    ],
    suitableFor: "Natural, relaxed and transitioning hair needing moisture and softness.",
    image: "/images/lf/eb-salon-wash.jpg",
    priceGuide: "From GHS 80",
    depositAmount: 30,
  },
  {
    slug: "deep-moisture",
    name: "Mizani Intense Moisture Treatment",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Clarifies buildup, opens cuticles & deeply hydrates hair (ideal monthly reset)",
    description:
      "Provides two main benefits: first, it clarifies and removes buildup accumulated from previous products and residuals so pores and cuticles are clear; second, your hair receives deep water and moisture from the Mizani treatment set. Ideal on a monthly basis to reset your hair.",
    benefits: [
      "Clarifies stubborn product buildup blocking moisture",
      "Opens pores and cuticles so hair can absorb water",
      "Restores softness, bounce and long-lasting hydration",
      "Ideal monthly hair and scalp reset",
    ],
    steps: [
      "Hair and scalp buildup assessment",
      "Mizani gentle clarifying cleanse",
      "Intense Moisture Fusion mask & hydration",
      "25 Miracle Milk leave-in and seal",
    ],
    suitableFor: "Dry, dull or product-heavy natural and relaxed hair needing a monthly reset.",
    image: "/images/lf/t-mizani-moisture.jpg",
    priceGuide: "GHS 350",
    depositAmount: 100,
  },
  {
    slug: "bentonite-clay",
    name: "Bentonite Clay Detox (Add-on)",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Add-on detox that clears scalp microbes, removes water metals & resets curls",
    description:
      "A therapeutic detox add-on with dual benefits for scalp and hair. For the scalp, it thoroughly cleans buildup that promotes microbial growth and issues like dandruff and seborrheic dermatitis, supporting healthy hair growth. For the hair, it removes metals from water, resets curls, and lets hair receive water. Add-on service only (not standalone).",
    benefits: [
      "Clears scalp buildup linked to dandruff & seborrheic dermatitis",
      "Removes mineral and metal residue from water",
      "Resets curls and helps hair absorb moisture",
      "Promotes a cleaner, healthier growing environment",
    ],
    steps: [
      "Clay mask applied to scalp and strands (booked with a wash or treatment)",
      "Processing time to draw out impurities and metals",
      "Thorough warm rinse before conditioning",
    ],
    suitableFor: "Add-on to any wash or treatment for buildup, dull curls, or scalp congestion.",
    image: "/images/lf/eb-curl-define.jpg",
    priceGuide: "From GHS 100 (Add-on only)",
    depositAmount: 30,
  },
  {
    slug: "aphogee-protein",
    name: "Aphogee Protein Treatment",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Potent heat-activated hydrolysed protein to repair breakage & excessive shedding",
    description:
      "Potent treatment for repairing and rebuilding weak and fragile hair strands. We use hydrolysed protein activated with heat so it penetrates the hair shaft and repairs damage—especially from repeated heat and chemicals. Ideal for breakage and excessive shedding. Because clients react differently, we perform an allergy test before proceeding.",
    benefits: [
      "Rebuilds compromised hair structure and stops breakage",
      "Significantly reduces excessive shedding and snapping",
      "Repairs damage from repeated heat or chemical use",
      "Includes a pre-service allergy patch check and balancing moisture",
    ],
    steps: [
      "Pre-service allergy test & strand assessment",
      "Keratin & Green Tea clarifying wash",
      "Heat-activated Aphogee Two-Step Protein application",
      "Balancing Moisturizer & ProVitamin Leave-In seal",
    ],
    suitableFor: "Weak, fragile, breaking, shedding, heat-damaged, or relaxed hair.",
    image: "/images/lf/t-aphogee-protein.jpg",
    priceGuide: "GHS 300",
    depositAmount: 80,
  },
  {
    slug: "organic-protein",
    name: "Organic Protein Treatment",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Gentle flaxseed & fenugreek protein strengthening for sensitive strands",
    description:
      "Formulated with natural organic proteins including flaxseed and fenugreek. Designed for clients who respond wonderfully to gentler plant-based strengthening or prefer an organic alternative to Aphogee while still reinforcing weak strands.",
    benefits: [
      "Gentle plant-based strengthening from flaxseed and fenugreek",
      "Reduces breakage while preserving natural softness",
      "Great option for clients sensitive to synthetic protein",
      "Follows with soothing moisture conditioning",
    ],
    steps: [
      "Strand elasticity check",
      "Gentle cleansing wash",
      "Organic flaxseed & fenugreek protein infusion",
      "Moisturising rinse and leave-in seal",
    ],
    suitableFor: "Natural and relaxed hair needing gentle strength without heavy protein stiffness.",
    image: "/images/lf/eb-coils-back.jpg",
    priceGuide: "GHS 150",
    depositAmount: 50,
  },
  {
    slug: "ayurvedic-protein",
    name: "Ayurvedic Treatment",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Herbal infusion with amla, moringa, neem, cloves & hibiscus for growth & scalp",
    description:
      "A rich herbal treatment crafted with amla, moringa, neem, cloves, hibiscus, and complementary botanicals. These herbs carry natural antimicrobial properties that address scalp issues, stimulate hair growth, improve scalp blood circulation, and deeply nourish hair strands.",
    benefits: [
      "Antimicrobial herbs help soothe and balance scalp issues",
      "Stimulates hair growth and improves blood circulation",
      "Nourishes and thickens hair strands naturally",
      "Restores shine and resilience without harsh chemicals",
    ],
    steps: [
      "Scalp and strand assessment",
      "Warm cleanse",
      "Fresh Ayurvedic herbal blend application",
      "Moisturising conditioner and seal",
    ],
    suitableFor: "Thinning edges, slow growth, scalp discomfort, and natural or relaxed hair.",
    image: "/images/lf/eb-trio.jpg",
    priceGuide: "GHS 300",
    depositAmount: 80,
  },
  {
    slug: "scalp-treatment",
    name: "Scalp Treatment",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Pre-shampoo soothing care & medicated cleanse for dandruff & seborrheic dermatitis",
    description:
      "Targeted at clients experiencing dandruff and seborrheic dermatitis. We apply a special pre-shampoo treatment to lift buildup and soothe the scalp, then continue with medicated shampoo and deep conditioning. While some scalp conditions relate to internal inflammation, infrequent cleansing is a common trigger—and anyone wanting a refreshed, calm scalp can add this to their routine.",
    benefits: [
      "Loosens stubborn flakes and relieves itching",
      "Medicated shampoo + soothing pre-shampoo care",
      "Followed by deep conditioning so strands stay soft",
      "Refreshes and resets even healthy scalps",
    ],
    steps: [
      "Detailed scalp inspection",
      "Pre-shampoo buildup-lifting & soothing treatment",
      "Medicated shampoo cleanse",
      "Deep conditioning & aftercare guidance",
    ],
    suitableFor: "Dandruff, seborrheic dermatitis, itchy/flaky scalps, or routine scalp refresh.",
    image: "/images/lf/eb-scalp-dropper.jpg",
    priceGuide: "GHS 150",
    depositAmount: 50,
  },
  {
    slug: "protective-styling",
    name: "Twists & Protective Styling",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Twists, flat twists, cornrows and mini braids",
    description:
      "Low-manipulation styles that protect your ends and help you retain length: jumbo, medium and mini twists (with mousse), our Trio Combo rich moisture twists, flat twists, cornrows and mini braids. Trimming is free for first-time clients.",
    benefits: [
      "Protects ends and retains length",
      "Less daily manipulation",
      "Styles finished with moisture",
    ],
    steps: [
      "Wash or prep (booked separately if needed)",
      "Moisturise and section",
      "Install your chosen style",
      "Finish with mousse or styling",
    ],
    suitableFor: "Natural hair of all lengths.",
    image: "/images/lf/eb-twists.jpg",
    priceGuide: "From GHS 10 (see the full price list)",
    depositAmount: 20,
  },
  {
    slug: "locs-care",
    name: "Locs Care",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "Consultation, washing and detox for locs",
    description:
      "Care for new and established locs: a consultation before installation, a normal wash to keep locs clean and fresh, and a detox treatment that removes deep build-up.",
    benefits: [
      "Clean, fresh locs",
      "Removes deep build-up",
      "Advice before you start your locs journey",
    ],
    steps: [
      "Consultation and scalp check",
      "Wash or detox",
      "Dry and finish",
    ],
    suitableFor: "Anyone with locs, or planning to start them.",
    image: "/images/lf/client-twists.jpg",
    priceGuide: "Consultation GHS 70 · Washing GHS 100 · Detox from GHS 350",
    depositAmount: 30,
  },
  {
    slug: "monthly-bundles",
    name: "Monthly Hair Bundles",
    category: "hair",
    categoryTitle: "Hair Care & Styling",
    duration: "",
    shortNote: "A month of moisture or strength-and-repair care",
    description:
      "Monthly subscription bundles for consistent results: the Moisture Restoration Bundle for dry hair, or the Strength and Repair Bundle for weak, breaking hair. Available for natural and relaxed hair.",
    benefits: [
      "Consistent care across the month",
      "Better value than single visits",
      "Routine built around your hair goal",
    ],
    steps: [
      "Hair assessment and goal setting",
      "Scheduled treatments through the month",
      "Progress check",
    ],
    suitableFor: "Natural or relaxed hair needing moisture or repair.",
    image: "/images/lf/eb-trio.jpg",
    priceGuide: "Relaxed hair GHS 450 – 500 · Natural hair GHS 500 – 600",
    depositAmount: 100,
  },

  // Makeup Treatments
  {
    slug: "barely-there",
    name: "Barely There Makeup",
    category: "makeup",
    categoryTitle: "Professional Makeup Artistry",
    duration: "",
    shortNote: "Fresh, skin-like makeup that looks like you, only better",
    description:
      "Our lightest look: evened-out skin, groomed brows, soft definition and a natural lip. Perfect for everyday, work, photos or anyone new to makeup.",
    benefits: [
      "Natural, skin-like finish",
      "Comfortable and lightweight",
      "Matched to your skin tone",
    ],
    steps: [
      "Skin prep and moisture",
      "Light, even base",
      "Brows, soft eyes and lips",
    ],
    suitableFor: "Everyday wear, work, photos and first-time makeup clients.",
    image: "/images/lf/t-barely-glam.jpg",
    priceGuide: "GHS 150",
    depositAmount: 50,
  },
  {
    slug: "soft-glam",
    name: "Soft Glam Makeup",
    category: "makeup",
    categoryTitle: "Professional Makeup Artistry",
    duration: "60 min",
    shortNote: "Subtle, radiant everyday elegance with skin-like finish",
    description:
      "Designed to elevate your natural beauty with an undetectable, glowing complexion. Features seamless undertone matching, subtle sculpting, feather-light lashes, and hydrating nude or rosy lips.",
    benefits: [
      "Flawless skin-like radiance without cakey heaviness",
      "Long-lasting finish comfortable for daytime or evening",
      "Precisely color-matched to African skin undertones",
      "Photography-ready with zero flashback",
    ],
    steps: [
      "PharmD skin prep & barrier hydration primer",
      "Air-light base application and seamless blending",
      "Soft neutral eye styling & lash enhancement",
      "Long-wear hydration setting mist",
    ],
    suitableFor: "Graduations, birthdays, photo sessions, corporate dinners, or dates.",
    image: "/images/lf/t-soft-glam.jpg",
    video: "/videos/soft-glam.mp4",
    priceGuide: "GHS 200",
    depositAmount: 100,
  },
  {
    slug: "full-glam",
    name: "Full Glam Artistry",
    category: "makeup",
    categoryTitle: "Professional Makeup Artistry",
    duration: "90 min",
    shortNote: "Dramatic, sculpted red-carpet event styling",
    description:
      "High-impact luxury beauty with sculpted cheekbones, bold smokey or cut-crease eyes, luxury lashes, and statement lips crafted to command the spotlight for hours.",
    benefits: [
      "24-hour waterproof and sweat-resistant durability",
      "Sculpted contouring tailored to your facial structure",
      "High-definition camera ready finish",
      "Complete touch-up advice and setting protocol",
    ],
    steps: [
      "Complexion balancing prep",
      "High-definition foundation & contour sculpting",
      "Statement eye artistry & multi-dimensional pigments",
      "Luxury lash application & transfer-proof lip seal",
    ],
    suitableFor: "Parties, galas, red-carpet events, pageants, and high-fashion shoots.",
    image: "/images/lf/eb-trio.jpg",
    priceGuide: "GHS 300",
    depositAmount: 100,
  },
  {
    slug: "bridal-package",
    name: "Luxury Bridal Artistry",
    category: "makeup",
    categoryTitle: "Professional Makeup Artistry",
    duration: "Consult & Event Day",
    shortNote: "Comprehensive wedding day concierge styling & preview trial",
    description:
      "The premier bridal beauty experience. Includes an in-depth preliminary consultation, skin analysis by our Doctor of Pharmacy, pre-wedding trial session, and bespoke on-site wedding day artistry with bridal kit.",
    benefits: [
      "Includes full bridal preview trial session",
      "PharmD bridal skincare timeline guidance 4 weeks prior",
      "Concierge day-of timeline and bridesmaid coordination",
      "Touch-up kit included for evening reception",
    ],
    steps: [
      "Initial consultation & bridal skin assessment",
      "Full bridal preview trial in studio",
      "Skin prep regimen coordination",
      "Wedding day VIP concierge styling",
    ],
    suitableFor: "Brides seeking perfection, peace of mind, and timeless elegance on their wedding day.",
    image: "/images/lf/t-bridal-glam.jpg",
    priceGuide: "From GHS 650 (Regular) · Deluxe & Luxury packages up to GHS 5,000",
    depositAmount: 325,
  },

  // Skincare Treatments
  {
    slug: "skin-consult",
    name: "Skin Health Consultation",
    category: "skin",
    categoryTitle: "Skincare Consulting & Retail",
    duration: "45 min",
    shortNote: "One-on-one pharmaceutical analysis by Doctor of Pharmacy",
    description:
      "A comprehensive clinical assessment conducted by a licensed Doctor of Pharmacy (PharmD). We analyze your current skin barrier integrity, lifestyle factors, previous product reactions, and hormonal causes of hyperpigmentation or acne.",
    benefits: [
      "Evidence-based pharmaceutical skincare evaluation",
      "Identifies irritants and comedogenic ingredients in current routine",
      "Customized AM/PM routine protocol with proven actives",
      "Direct access to dermatologist-grade authentic products",
    ],
    steps: [
      "Clinical questionnaire & skin history review",
      "Magnified barrier and pore examination",
      "Routine audit and ingredient interaction check",
      "Written prescription-level care regimen",
    ],
    suitableFor: "Anyone struggling with persistent hyperpigmentation, acne, eczema, barrier damage, or product confusion.",
    image: "/images/lf/eb-scalp-dropper.jpg",
    priceGuide: "GHS 150 (Credited toward curated product purchases)",
    depositAmount: 50,
  },
  {
    slug: "product-retail",
    name: "Curated Skincare & Hair Retail",
    category: "skin",
    categoryTitle: "Skincare Consulting & Retail",
    duration: "In-Store & Online",
    shortNote: "Authentic dermatological brands, cleansers, serums, and sunscreens",
    description:
      "Carefully vetted, 100% authentic dermatological and hair care products selected by our PharmD team. From barrier-repairing ceramides and gentle chemical exfoliants to mineral sunscreens leaving zero white cast.",
    benefits: [
      "100% genuine guaranteed products—no counterfeit cosmetics",
      "Safe formulations for melanin-rich skin",
      "PharmD on-site guidance to choose the right concentration",
      "Hair and scalp wellness supplements available",
    ],
    steps: [
      "Needs assessment",
      "Texture & sensitivity patch testing",
      "Routine integration instructions",
    ],
    suitableFor: "Clients wanting verified, effective skincare and hair maintenance products in Ho.",
    image: "/images/lf/eb-green-afro.jpg",
    priceGuide: "Retail prices per product",
    depositAmount: 50,
  },
  {
    slug: "regimen-design",
    name: "Post-Treatment Regimen Design",
    category: "skin",
    categoryTitle: "Skincare Consulting & Retail",
    duration: "Ongoing",
    shortNote: "Personalized maintenance protocol for long-term skin health",
    description:
      "Custom ongoing skin coaching to protect your salon investments. We track your skin's response over 6 to 12 weeks, fine-tuning actives like niacinamide, azelaic acid, or retinoids safely.",
    benefits: [
      "Prevents post-inflammatory hyperpigmentation (PIH)",
      "Monitored barrier tolerance and recovery",
      "Seasonal routine adaptations",
      "WhatsApp follow-up checks with front desk",
    ],
    steps: [
      "Baseline evaluation",
      "4-week check-in & adjustment",
      "Long-term maintenance guide",
    ],
    suitableFor: "Clients serious about sustaining their glowing, even-toned results.",
    image: "/images/lf/eb-celebrate.jpg",
    priceGuide: "Included with consultations or treatment packages",
    depositAmount: 50,
  },
];

export const PILLARS: readonly Pillar[] = [
  {
    id: "hair",
    title: "Hair Care & Styling",
    subtitle: "For Natural Hair, Relaxed Hair & Locs",
    blurb:
      "Washing, treatments, protective styles and monthly bundles that strengthen, moisturise and protect your hair.",
    images: ["/images/lf/eb-afro-portrait.jpg", "/images/lf/eb-twists.jpg"],
    gradient: "from-[#a0684f] via-[#7d4e39] to-[#4e2f20]",
    accentColor: "#d9a99a",
    badge: "Texture & Scalp Care",
    priceNote: "Washing, treatments, styling and bundles · see the full price list",
    treatments: TREATMENTS.filter((t) => t.category === "hair"),
  },
  {
    id: "makeup",
    title: "Professional Makeup Artistry",
    subtitle: "Soft Glam, Bridal & Editorial Looks",
    blurb:
      "Skin-like flawless finish tailored to your facial structure and tone for everyday luxury or special occasions.",
    images: ["/images/lf/eb-afro-portrait.jpg", "/images/lf/eb-group-green.jpg"],
    gradient: "from-[#9e5263] via-[#7a3749] to-[#4a1c29]",
    accentColor: "#f6ece6",
    badge: "Flawless Artistry",
    priceNote: "Barely there, soft glam, full glam and bridal · see each look for its price",
    treatments: TREATMENTS.filter((t) => t.category === "makeup"),
  },
  {
    id: "skin",
    title: "Skincare Consulting & Retail",
    subtitle: "PharmD Doctor of Pharmacy Led",
    blurb:
      "Clinical skincare assessments and evidence-based routines formulated for hyperpigmentation, acne, and barrier repair.",
    images: ["/images/lf/eb-green-afro.jpg", "/images/lf/eb-scalp-dropper.jpg"],
    gradient: "from-[#2f5d4a] via-[#1f4a3a] to-[#123126]",
    accentColor: "#a9bfa9",
    badge: "PharmD Supervised",
    priceNote: "Consultation credited toward curated retail purchase",
    treatments: TREATMENTS.filter((t) => t.category === "skin"),
  },
];

export function getTreatmentBySlug(slug: string): Treatment | undefined {
  return TREATMENTS.find((t) => t.slug === slug);
}

export function getTreatmentsByCategory(category: PillarId): readonly Treatment[] {
  return TREATMENTS.filter((t) => t.category === category);
}

export function getPillarById(id: PillarId): Pillar | undefined {
  return PILLARS.find((p) => p.id === id);
}

export interface WhatsAppFormPayload {
  fullName: string;
  phone: string;
  email?: string;
  preferredDate: string;
  preferredTime: string;
  serviceNeeded: string;
  hairType: string;
  hairLength: string;
  preferredStyle: string;
  clientStatus?: string;
  referralSource?: string;
  referredBy?: string;
  depositReference?: string;
}

export function formatWhatsAppBookingMessage(payload: WhatsAppFormPayload): string {
  const depositLine = payload.depositReference
    ? `\n💳 Paystack Deposit Ref: ${payload.depositReference}`
    : "";
  const clientStatusLine = payload.clientStatus
    ? `\n🆕 Client Status: ${payload.clientStatus}`
    : "";
  const referralDetail = payload.referredBy
    ? `${payload.referralSource || "Referral"} (${payload.referredBy})`
    : payload.referralSource || "";
  const referralLine = referralDetail
    ? `\n📣 Heard About Us / Referral: ${referralDetail}`
    : "";

  return `Thank you for contacting Lovely Fobie Glam and Health Consult! Please let us know how we can help you.
Our working days are Monday, Tuesday, Wednesday,Friday and Saturday. Time: 9am to 8pm. Booking times are 9am, 12pm and 3pm
✨ HAIR APPOINTMENT BOOKING FORM ✨
Lovely Fobie Glam and Health Consult

Please fill in the details below to secure your appointment 😊

👤 Full Name: ${payload.fullName || "—"}
📞 Phone Number: ${payload.phone || "—"}${payload.email ? `\n✉️ Email: ${payload.email}` : ""}${clientStatusLine}${referralLine}
📅 Preferred Date: ${payload.preferredDate || "—"}
⏰ Preferred Time: ${payload.preferredTime || "—"}
💇🏽‍♀️ Service Needed: ${payload.serviceNeeded || "—"}
🧵 Hair Type: ${payload.hairType || "—"}
📏 Hair Length: ${payload.hairLength || "—"}
🎨 Preferred Style: ${payload.preferredStyle || "—"}${depositLine}
📸 Please send inspiration pictures if available.

⚠️ Salon Policy:
• Please come on time
• You can make a deposit before the service 
• Hair should be unbraided before coming unless very tangled and must be included in the service 
• Late arrivals beyond 30minutes may be rescheduled.

Thank you for booking with us 💕`;
}

export function generateWhatsAppBookingUrl(payload: WhatsAppFormPayload): string {
  const text = formatWhatsAppBookingMessage(payload);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
