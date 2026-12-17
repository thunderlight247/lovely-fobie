"use client";

import { ConsentBox, LegalLink, PAYSTACK_FEE_NOTE } from "@/components/legal/consent";
import { FeeBreakdown } from "@/components/shop/fee-breakdown";
import { dayOffMessage, describeDaysOff, upcomingDaysOff } from "@/lib/days-off";
import { chargeFor } from "@/lib/fees";
import { formatGhs } from "@/lib/products";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Image from "@/components/ui/image";
import { CheckIcon, ChevronIcon, WhatsAppIcon } from "@/components/ui/icons";
import { useSiteSettings } from "@/components/site-settings-provider";
import { whatsappHref } from "@/lib/site-settings";
import { BOOKING_TIMES, HAIR_LENGTHS, HAIR_THICKNESS, HAIR_TYPES, type PillarId } from "@/lib/site";
import { HAIR_CHARGE_NOTE, STYLING_SERVICE, depositFor, isPayInFull, peopleFromAnswer } from "@/lib/deposits";
import { NO_STYLE, OTHER_STYLE, canAddStyling, stylePrice, type StyleOption } from "@/lib/styling";
import type { Promo } from "@/lib/promo";
import { FIRST_TIME_CLIENT, addOnsDeposit, isAddOn, isFirstVisitFree, joinNames, takesAddOns } from "@/lib/add-ons";
import { ServiceBadges } from "@/components/ui/service-badges";
import { HairTreatmentGuide, SkinProductNote } from "@/components/booking/care-guides";
import type { RecommendedProduct } from "@/lib/care-guide";

/* ------------------------------------------------------------------ */
/* Data passed from the server (prices and deposits include dashboard  */
/* edits, so the deposit shown is the one Paystack will charge).        */
/* ------------------------------------------------------------------ */

export interface BookingCategory {
  id: PillarId;
  title: string;
  subtitle: string;
  image: string;
}

export interface BookingService {
  slug: string;
  name: string;
  category: PillarId;
  shortNote: string;
  priceGuide: string;
  duration: string;
  depositAmount: number;
  basePrice?: number;
  image: string;
}

/* ------------------------------------------------------------------ */
/* Questions: each service only asks what matters for it.              */
/* ------------------------------------------------------------------ */

interface ChoiceQuestion {
  kind: "choice";
  id: string;
  label: string; // short label for the summary / WhatsApp message
  title: string;
  help?: string;
  options: readonly { value: string; hint?: string }[];
}
interface TextQuestion {
  kind: "text";
  id: string;
  label: string;
  title: string;
  help?: string;
  placeholder: string;
}
type Question = ChoiceQuestion | TextQuestion;

const opts = (...values: string[]) => values.map((value) => ({ value }));

const HAIR_TYPE_Q: ChoiceQuestion = {
  kind: "choice",
  id: "hairType",
  label: "Hair type",
  title: "What is your hair like right now?",
  options: opts(...HAIR_TYPES),
};
const HAIR_LENGTH_Q: ChoiceQuestion = {
  kind: "choice",
  id: "hairLength",
  label: "Hair length",
  title: "How long is your hair?",
  options: [
    { value: HAIR_LENGTHS[0], hint: "Above the ears to chin" },
    { value: HAIR_LENGTHS[1], hint: "Chin to shoulders" },
    { value: HAIR_LENGTHS[2], hint: "Past the shoulders" },
  ],
};

const HAIR_THICKNESS_Q: ChoiceQuestion = {
  kind: "choice",
  id: "hairThickness",
  label: "Hair thickness",
  title: "How thick is your hair?",
  help: "This helps us plan your time and price.",
  options: opts(...HAIR_THICKNESS),
};

/** Every studio booking can add a style; for the styling service it is the main choice. */
function styleQuestion(service: BookingService, styles: readonly StyleOption[]): ChoiceQuestion {
  const required = service.slug === STYLING_SERVICE;
  return {
    kind: "choice",
    id: "style",
    label: "Styling",
    title: required ? "Which style would you like?" : "Would you like to add hair styling?",
    help: HAIR_CHARGE_NOTE,
    options: [
      ...(required ? [] : [{ value: NO_STYLE, hint: `Just my ${service.name}` }]),
      ...styles.map((s) => ({ value: s.name, hint: s.price })),
      { value: OTHER_STYLE, hint: "Tell us what you want; priced at the studio" },
    ],
  };
}

/** The questions for a service, with styling (and what we need to know for it) before the notes. */
function questionsFor(service: BookingService, answers: Record<string, string>, styles: readonly StyleOption[]): Question[] {
  const base = baseQuestions(service);
  if (!canAddStyling(service)) return base;
  const styled = !!answers.style && answers.style !== NO_STYLE;
  const extra: Question[] = [styleQuestion(service, styles)];
  if (service.category !== "hair" && styled) extra.push(HAIR_LENGTH_Q, HAIR_THICKNESS_Q);
  return base.flatMap((q) => {
    if (q.id !== "notes") return [q];
    const notes = answers.style === OTHER_STYLE ? { ...q, title: "Which style would you like?", help: "Describe the style, and anything else we should know." } : q;
    return [...extra, notes];
  });
}

function baseQuestions(service: BookingService): Question[] {
  if (service.slug === "online-hair-consultation") {
    return [
      {
        kind: "choice",
        id: "meeting",
        label: "Consultation by",
        title: "How would you like to meet?",
        help: "Our team will arrange the call with you.",
        options: opts("WhatsApp video call", "Google Meet", "Phone call"),
      },
      HAIR_TYPE_Q,
      {
        kind: "text",
        id: "notes",
        label: "Notes",
        title: "What would you like help with?",
        placeholder: "e.g. breakage, slow growth, a routine for my 4C hair…",
      },
    ];
  }
  switch (service.category) {
    case "hair":
      return [
        HAIR_TYPE_Q,
        HAIR_LENGTH_Q,
        HAIR_THICKNESS_Q,
        {
          kind: "text",
          id: "notes",
          label: "Notes",
          title: "Anything we should know?",
          help: "You can send inspiration photos on WhatsApp after booking.",
          placeholder: "e.g. the style you'd like, scalp concerns, how tangled your hair is…",
        },
      ];
    case "makeup":
      return [
        {
          kind: "choice",
          id: "occasion",
          label: "Occasion",
          title: "What is the occasion?",
          options: opts("Birthday", "Photoshoot", "Party or event", "Graduation", "Everyday glam", "Something else"),
        },
        {
          kind: "text",
          id: "notes",
          label: "Notes",
          title: "Tell us about the look you want",
          help: "Mention any allergies or skin sensitivities.",
          placeholder: "e.g. soft brown tones, no heavy lashes, sensitive skin…",
        },
      ];
    case "bridal":
      return [
        {
          kind: "choice",
          id: "tier",
          label: "Products",
          title: "Which products would you like?",
          help: "Both prices are listed on the service page.",
          options: [
            { value: "Regular", hint: "Our professional studio kit" },
            { value: "High End Products", hint: "Luxury brands for a premium finish" },
          ],
        },
        {
          kind: "choice",
          id: "venue",
          label: "Where",
          title: "Where should we do your makeup?",
          options: [
            { value: "In the studio" },
            { value: "Home or venue within Ho", hint: "GHS 150 extra" },
            { value: "Outside Ho", hint: "Quoted according to distance" },
          ],
        },
        service.slug === "bridal-party"
          ? {
              kind: "choice",
              id: "party",
              label: "People",
              title: "How many people need makeup?",
              options: opts("1", "2–3", "4–6", "7 or more"),
            }
          : {
              kind: "choice",
              id: "party",
              label: "Others needing makeup",
              title: "Does anyone else need makeup?",
              help: "Mothers of the couple or bridesmaids.",
              options: opts("Just me", "1–2 others", "3–5 others", "6 or more"),
            },
        {
          kind: "text",
          id: "notes",
          label: "Notes",
          title: "Tell us about your wedding",
          placeholder: "e.g. ceremony times, colours, the look you have in mind…",
        },
      ];
    case "training":
      return [
        {
          kind: "choice",
          id: "experience",
          label: "Experience",
          title: "How much experience do you have?",
          options: [
            { value: "Complete beginner" },
            { value: "Some experience", hint: "I practise on myself, friends or family" },
            { value: "Working professional", hint: "I want to build my skills further" },
          ],
        },
        {
          kind: "text",
          id: "notes",
          label: "Notes",
          title: "What would you like to achieve from the course?",
          placeholder: "e.g. start my own business, learn bridal makeup, care for my own hair…",
        },
      ];
    case "skin":
      return [
        {
          kind: "choice",
          id: "concern",
          label: "Main concern",
          title: "What would you most like help with?",
          options: opts("Acne & breakouts", "Dark spots & uneven tone", "Dry or dull skin", "Sensitive skin", "Ageing & fine lines", "Not sure yet"),
        },
        {
          kind: "text",
          id: "notes",
          label: "Notes",
          title: "Anything our pharmacist should know?",
          placeholder: "e.g. products you use now, allergies, medication…",
        },
      ];
  }
}

const CLIENT_STATUS = [FIRST_TIME_CLIENT, "Returning client"] as const;
const REFERRAL_SOURCES = ["Instagram", "TikTok", "Facebook", "Google Search", "Friend / Referral", "Walk-in / Passing by", "Other"] as const;
const BRIDAL_TIMES = ["Early morning (before 6:00 AM)", "Morning", "Afternoon", "Not sure yet"] as const;

/* ------------------------------------------------------------------ */

interface Draft {
  category: PillarId | null;
  serviceSlug: string | null;
  /** Add-on services booked with the main service */
  addOns: string[];
  answers: Record<string, string>;
  date: string;
  time: string;
  clientStatus: string;
  referralSource: string;
  referredBy: string;
  referrerPhone: string;
  fullName: string;
  phone: string;
  email: string;
}

const EMPTY: Draft = {
  category: null,
  serviceSlug: null,
  addOns: [],
  answers: {},
  date: "",
  time: "",
  clientStatus: "",
  referralSource: "",
  referredBy: "",
  referrerPhone: "",
  fullName: "",
  phone: "",
  email: "",
};

const DRAFT_KEY = "lovely_fobie_booking_v2";

function readDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Draft>) } : null;
  } catch {
    return null;
  }
}
function saveDraft(d: Draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    // private mode: the booking still works, it just isn't remembered
  }
}

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function prettyDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Jumbo Twist (From GHS 20)" */
function styleLabel(name: string, styles: readonly StyleOption[]): string {
  const style = styles.find((s) => s.name === name);
  return style ? `${name} (${style.price})` : name;
}

/** True when the studio is closed that day (from the opening hours set in the Studio Desk). */
function isClosedDay(iso: string, closedDays: string[]): boolean {
  return closedDays.includes(WEEKDAYS[new Date(`${iso}T12:00:00`).getDay()]);
}

type Step =
  | { id: "category" }
  | { id: "service" }
  | { id: `q:${string}`; question: Question }
  | { id: "addons" }
  | { id: "date" }
  | { id: "time" }
  | { id: "visit" }
  | { id: "referral" }
  | { id: "contact" }
  | { id: "review" };

/* ------------------------------------------------------------------ */

export function BookingWizard({
  categories,
  services,
  styles,
  initialCategory,
  initialService,
  promo = null,
  skinProducts = [],
}: {
  categories: BookingCategory[];
  services: BookingService[];
  styles: StyleOption[];
  initialCategory?: PillarId;
  initialService?: string;
  /** Promotion running today (decided by the server) */
  promo?: Promo | null;
  /** Products the pharmacist may recommend at a skincare consultation */
  skinProducts?: RecommendedProduct[];
}) {
  const params = useSearchParams();
  const { contact, hours } = useSiteSettings();
  const closedDays = hours.filter((h) => h.closed).map((h) => h.day);
  const openDays = hours.filter((h) => !h.closed).map((h) => h.day);
  const returnStatus = params.get("status");
  const returnReference = params.get("reference") ?? "";

  const requested = initialService ? services.find((s) => s.slug === initialService) : undefined;
  // An add-on can't be booked alone: its page starts at "pick a main service" with the add-on ticked.
  const startAddOn = requested && isAddOn(requested.slug) ? requested : undefined;
  const lockedService = startAddOn ? undefined : requested;
  const lockedCategory = lockedService?.category ?? startAddOn?.category ?? initialCategory;
  const mainServices = services.filter((s) => !isAddOn(s.slug));

  const [draft, setDraft] = useState<Draft>({
    ...EMPTY,
    category: lockedCategory ?? null,
    serviceSlug: lockedService?.slug ?? null,
    addOns: startAddOn ? [startAddOn.slug] : [],
  });
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [agreed, setAgreed] = useState(false);
  /** An add-on picked from the hair treatment guide, waiting for its main service */
  const [guideAddOn, setGuideAddOn] = useState<string | null>(null);
  const [deposit, setDeposit] = useState<
    | { state: "checking" }
    | {
        state: "ok";
        reference: string;
        amount: number;
        testMode: boolean;
        accessUrl: string | null;
        manageUrl: string | null;
        booking: { service: string; date: string | null; time: string | null; name: string } | null;
      }
    | { state: "failed"; message: string }
    | null
  >(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const service = services.find((s) => s.slug === draft.serviceSlug);
  const category = categories.find((c) => c.id === draft.category);
  /** Add-ons this main service can take, and the ones chosen. */
  const addOnChoices = service && takesAddOns(service) ? services.filter((s) => isAddOn(s.slug) && s.category === service.category) : [];
  const chosenAddOns = addOnChoices.filter((a) => (draft.addOns ?? []).includes(a.slug));
  const firstVisit = draft.clientStatus === FIRST_TIME_CLIENT;
  const addOnLabel = (a: BookingService) =>
    isFirstVisitFree(a.slug) ? `${a.name} (${firstVisit ? "free on your first visit" : `${a.priceGuide.replace(/\s*\(.*\)$/, "")}, paid at the studio`})` : a.name;

  const steps = useMemo<Step[]>(() => {
    const list: Step[] = [];
    if (!lockedCategory) list.push({ id: "category" });
    if (!lockedService) list.push({ id: "service" });
    if (service) {
      for (const q of questionsFor(service, draft.answers, styles)) list.push({ id: `q:${q.id}`, question: q });
      if (takesAddOns(service) && services.some((s) => isAddOn(s.slug) && s.category === service.category)) list.push({ id: "addons" });
      list.push({ id: "date" }, { id: "time" }, { id: "visit" }, { id: "referral" }, { id: "contact" }, { id: "review" });
    }
    return list;
  }, [lockedCategory, lockedService, service, draft.answers, styles, services]);

  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isBridal = service?.category === "bridal";
  const isOnline = service?.slug === "online-hair-consultation";

  // Back from Paystack: restore the saved booking and verify the payment.
  useEffect(() => {
    if (returnStatus !== "deposit_return" || !returnReference) return;
    const saved = readDraft();
    if (saved) setDraft(saved);
    setDeposit({ state: "checking" });
    const controller = new AbortController();
    fetch(`/api/verify-transaction?reference=${encodeURIComponent(returnReference)}`, { signal: controller.signal })
      .then(
        (r) =>
          r.json() as Promise<{
            verified?: boolean;
            reference: string;
            amount: number;
            test_mode: boolean;
            status?: string;
            error?: string;
            access_url?: string | null;
            manage_url?: string | null;
            booking?: { service: string; date: string | null; time: string | null; name: string } | null;
          }>,
      )
      .then((data) => {
        if (data.verified) {
          setDeposit({
            state: "ok",
            reference: data.reference,
            amount: data.amount,
            testMode: data.test_mode,
            accessUrl: data.access_url ?? null,
            manageUrl: data.manage_url ?? null,
            booking: data.booking ?? null,
          });
          try {
            sessionStorage.removeItem(DRAFT_KEY);
          } catch {
            // ignore
          }
        } else
          setDeposit({
            state: "failed",
            message:
              data.error ||
              (data.status === "abandoned"
                ? "The payment was not completed, so your booking is not confirmed yet. You can try again below."
                : "We could not confirm this deposit. If you were charged, send your reference to the front desk on WhatsApp."),
          });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setDeposit({ state: "failed", message: "We could not check your deposit right now. Please refresh the page to try again." });
      });
    return () => controller.abort();
  }, [returnStatus, returnReference]);

  // Move focus to each new question so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [stepIndex]);

  function update(patch: Partial<Draft>) {
    setDraft((d) => {
      const next = { ...d, ...patch };
      saveDraft(next);
      return next;
    });
  }

  function next() {
    setError(null);
    // No clamp here: choosing a service adds its questions in this same update,
    // so the step list grows after this call. Rendering clamps the index.
    setStepIndex((i) => i + 1);
  }
  function back() {
    setError(null);
    setStepIndex((i) => Math.max(i - 1, 0));
  }
  function goTo(id: Step["id"]) {
    const i = steps.findIndex((s) => s.id === id);
    if (i >= 0) {
      setError(null);
      setStepIndex(i);
    }
  }

  /* ---------- building the booking ---------- */

  function bookingDetails() {
    const qs = service ? questionsFor(service, draft.answers, styles) : [];
    const answers = qs
      .filter((q) => q.id !== "notes" && q.id !== "hairType" && q.id !== "hairLength" && q.id !== "style")
      .map((q) => ({ label: q.label, value: draft.answers[q.id] ?? "" }))
      .filter((a) => a.value);
    const notes = draft.answers.notes ?? "";
    // The dashboard stores one notes field: answers first, then the client's own words.
    return [...answers.map((a) => `${a.label}: ${a.value}`), notes].filter(Boolean).join(" · ");
  }

  /** What the client pays now (the server works this out the same way). */
  const stylingOffered = !!service && canAddStyling(service);
  const addedStylePrice = stylingOffered ? stylePrice(draft.answers.style, styles) : undefined;
  const discountPercent = promo?.servicePercent ?? 0;
  const amountDue = service
    ? depositFor(service, {
        stylePrice: addedStylePrice,
        tier: draft.answers.tier,
        people: service.slug === "bridal-party" ? peopleFromAnswer(draft.answers.party) : 1,
        discountPercent,
      }) + addOnsDeposit(chosenAddOns, discountPercent)
    : 0;
  const payInFull = service ? isPayInFull(service.slug) : false;

  async function payDeposit() {
    if (!service) return;
    setError(null);
    setSubmitting(true);
    saveDraft(draft);
    try {
      const res = await fetch("/api/initialize-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consent: agreed,
          email: draft.email.trim(),
          service: service.slug,
          addOns: chosenAddOns.map((a) => a.slug),
          details: {
            fullName: draft.fullName.trim(),
            phone: draft.phone.trim(),
            preferredDate: draft.date,
            preferredTime: draft.time,
            hairType: draft.answers.hairType ?? "",
            hairLength: draft.answers.hairLength ?? "",
            style: draft.answers.style ?? "",
            preferredStyle: bookingDetails(),
            clientStatus: draft.clientStatus,
            referralSource: draft.referralSource,
            referredBy: draft.referredBy.trim(),
            referrerName: draft.referralSource === "Friend / Referral" ? draft.referredBy.trim() : "",
            referrerPhone: draft.referralSource === "Friend / Referral" ? draft.referrerPhone.trim() : "",
            tier: draft.answers.tier ?? "",
            party: draft.answers.party ?? "",
          },
        }),
      });
      const data = (await res.json()) as { authorization_url?: string; error?: string };
      if (!res.ok || !data.authorization_url) throw new Error(data.error || "Could not start the payment. Please try again.");
      window.location.assign(data.authorization_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the payment. Please try again.");
      setSubmitting(false);
    }
  }

  /* ---------- rendering ---------- */

  if (deposit) {
    return (
      <Shell>
        {deposit.state === "checking" && <p className="py-10 text-center text-[16px]">Checking your deposit with Paystack…</p>}
        {deposit.state === "failed" && (
          <div className="py-6 text-center">
            <h2 className="text-[28px] leading-tight">Deposit not confirmed</h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink/80">{deposit.message}</p>
            <button type="button" onClick={() => setDeposit(null)} className="btn-primary mt-6 px-8 py-3">
              Back To My Booking
            </button>
          </div>
        )}
        {deposit.state === "ok" && (
          <div className="py-4 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-forest text-white">
              <CheckIcon width={28} height={28} strokeWidth={2.2} />
            </span>
            <h2 className="mt-4 text-[28px] leading-tight">
              {deposit.accessUrl ? "Payment received!" : "You're booked!"}
            </h2>
            {deposit.booking && (
              <p className="mx-auto mt-3 max-w-md text-[16px] font-semibold text-forest-deep">
                {deposit.booking.service}
                {deposit.booking.date && ` · ${prettyDate(deposit.booking.date)}`}
                {deposit.booking.time && ` · ${deposit.booking.time}`}
              </p>
            )}
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink/80">
              We received GHS {deposit.amount.toFixed(2)}{deposit.testMode ? " (test mode)" : ""}. A confirmation is on its way to your phone
              {draft.email ? " and email" : ""}, and we will remind you an hour before your appointment.
            </p>
            {deposit.accessUrl && (
              <a href={deposit.accessUrl} className="btn-primary mt-6 inline-flex px-8 py-3.5">
                Fill Your Consultation Form &amp; Get Your Guides
              </a>
            )}
            {deposit.manageUrl && (
              <div className="mx-auto mt-6 max-w-md rounded-lg bg-mist p-4 text-[14px] leading-relaxed text-ink/80">
                <p>
                  Want to change or add a service before your visit? Use your private booking page. The link is also in your
                  confirmation message, so keep it safe.
                </p>
                <a href={deposit.manageUrl} className="mt-2 inline-block font-bold text-forest underline-offset-4 hover:underline">
                  Open My Booking →
                </a>
              </div>
            )}
            <p className="mt-4 text-[13px] text-ink/65">
              Reference: <span className="font-mono font-semibold text-forest">{deposit.reference}</span>
            </p>
            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/" className="btn-light border border-forest/30 px-6 py-3">
                Back To Home
              </Link>
              <a href={whatsappHref(contact, "Hello Lovely Fobie, I have a question about my booking.")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-3 text-[14px] font-bold text-forest hover:underline">
                <WhatsAppIcon width={16} height={16} /> Questions? Chat with us
              </a>
            </div>
          </div>
        )}
      </Shell>
    );
  }

  const progress = steps.length > 1 ? Math.round((stepIndex / (steps.length - 1)) * 100) : 0;
  const totalQuestions = service ? steps.length : undefined;

  return (
    <Shell>
      {/* Summary of what is being booked */}
      {service && (
        <div className="mb-6 flex items-center gap-4 rounded-lg bg-mist p-3 sm:p-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-md sm:size-[72px]">
            <Image src={service.image} alt="" fill sizes="72px" className="object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink/60">You are booking</p>
            <p className="truncate font-sans text-[17px] font-bold text-forest-deep">{service.name}</p>
            {chosenAddOns.length > 0 && <p className="truncate text-[13px] font-semibold text-ink/80">+ {joinNames(chosenAddOns.map((a) => a.name))}</p>}
            <p className="text-[13px] text-ink/75">{service.priceGuide}</p>
          </div>
          {lockedService ? (
            <Link href={`/book/${service.category}`} className="shrink-0 text-[13px] font-bold text-forest underline-offset-4 hover:underline">
              Change
            </Link>
          ) : (
            <button type="button" onClick={() => goTo("service")} className="shrink-0 text-[13px] font-bold text-forest underline-offset-4 hover:underline">
              Change
            </button>
          )}
        </div>
      )}

      {/* Progress */}
      {totalQuestions !== undefined && (
        <div className="mb-6" aria-hidden>
          <div className="flex justify-between text-[12px] font-semibold text-ink/60">
            <span>
              Step {stepIndex + 1} of {totalQuestions}
            </span>
            <span>{progress}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-tint">
            <div className="h-full rounded-full bg-forest transition-[width] duration-500 ease-out" style={{ width: `${Math.max(progress, 4)}%` }} />
          </div>
        </div>
      )}

      <section key={step.id} className="booking-step scroll-mt-28" aria-live="polite">
        {step.id === "category" && (
          <>
            <StepTitle ref={headingRef} title="What would you like to book?" help="Choose a service area to see its treatments." />
            <div className="grid gap-3 sm:grid-cols-2">
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    update({ category: c.id, serviceSlug: null, answers: {} });
                    next();
                  }}
                  className="group flex items-center gap-4 rounded-lg border border-line bg-white p-3 text-left transition-all hover:-translate-y-0.5 hover:border-forest hover:shadow-md focus-visible:border-forest"
                >
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-md">
                    <Image src={c.image} alt="" fill sizes="64px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-sans text-[16px] font-bold text-ink group-hover:text-forest">{c.title}</span>
                    <span className="block text-[13px] text-ink/70">{c.subtitle}</span>
                  </span>
                  <ChevronIcon className="shrink-0 text-forest" />
                </button>
              ))}
            </div>
            <NotSureHelper services={services} whatsapp={whatsappHref(contact, NOT_SURE_MESSAGE)} />
          </>
        )}

        {step.id === "service" && (
          <>
            <StepTitle
              ref={headingRef}
              title={category ? `Which ${category.title.toLowerCase()} service?` : "Which service?"}
              help={startAddOn ? undefined : "Pick one. You can book another service afterwards."}
            />
            {startAddOn && (
              <p role="status" className="mb-4 rounded-lg border border-gold/60 bg-gold/15 px-4 py-3 text-[15px] leading-relaxed text-gold-ink">
                <strong>{startAddOn.name}</strong> is an add-on, so it can&apos;t be booked on its own. Pick your main service below and
                we&apos;ll add it to the same booking.
              </p>
            )}
            {!startAddOn && guideAddOn && (
              <p role="status" className="mb-4 rounded-lg border border-gold/60 bg-gold/15 px-4 py-3 text-[15px] leading-relaxed text-gold-ink">
                <strong>{services.find((s) => s.slug === guideAddOn)?.name}</strong> is added. It is an add-on, so pick your main
                treatment below and we&apos;ll do both in the same visit.
              </p>
            )}
            {draft.category === "hair" && !startAddOn && (
              <HairTreatmentGuide
                className="mb-5"
                services={services.filter((s) => s.category === "hair")}
                onPick={(slug) => {
                  if (isAddOn(slug)) {
                    if (!(draft.addOns ?? []).includes(slug)) update({ addOns: [...(draft.addOns ?? []), slug] });
                    setGuideAddOn(slug);
                    headingRef.current?.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    return;
                  }
                  update({ serviceSlug: slug, answers: slug === draft.serviceSlug ? draft.answers : {} });
                  next();
                }}
              />
            )}
            {draft.category === "hair" && !startAddOn && (
              <p className="mb-3 text-[13px] font-bold uppercase tracking-[0.08em] text-ink/60">All hair services</p>
            )}
            <div className="grid gap-3">
              {mainServices
                .filter((s) => s.category === draft.category)
                .map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => {
                      update({ serviceSlug: s.slug, answers: s.slug === draft.serviceSlug ? draft.answers : {} });
                      next();
                    }}
                    className={`group flex items-center gap-4 rounded-lg border p-3 text-left transition-all hover:-translate-y-0.5 hover:border-forest hover:shadow-md ${
                      draft.serviceSlug === s.slug ? "border-forest bg-mist" : "border-line bg-white"
                    }`}
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-md">
                      <Image src={s.image} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-sans text-[16px] font-bold text-ink group-hover:text-forest">{s.name}</span>
                      <span className="block text-[13px] leading-snug text-ink/70">{s.shortNote}</span>
                      <span className="mt-0.5 block text-[13px] font-semibold text-forest">{s.priceGuide}</span>
                    </span>
                    <ChevronIcon className="shrink-0 text-forest" />
                  </button>
                ))}
            </div>
            {services.some((s) => isAddOn(s.slug) && s.category === draft.category) && (
              <div className="mt-5 rounded-lg bg-mist px-4 py-3">
                <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink/60">Add-ons</p>
                <ul className="mt-2 grid gap-2">
                  {services
                    .filter((s) => isAddOn(s.slug) && s.category === draft.category)
                    .map((s) => (
                      <li key={s.slug} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-ink/85">
                        <span className="font-semibold">{s.name}</span>
                        <ServiceBadges slug={s.slug} />
                      </li>
                    ))}
                </ul>
                <p className="mt-2 text-[13px] leading-snug text-ink/70">These can&apos;t be booked alone. Pick a main service and you can add them on the next steps.</p>
              </div>
            )}
            <NotSureHelper services={services} whatsapp={whatsappHref(contact, NOT_SURE_MESSAGE)} compact currentCategory={draft.category} />
            {!lockedCategory && (
              <button type="button" onClick={back} className="mt-5 text-[14px] font-bold text-ink/70 hover:text-forest">
                ← All service areas
              </button>
            )}
          </>
        )}

        {"question" in step && (
          <QuestionStep
            question={step.question}
            headingRef={headingRef}
            onBack={stepIndex > 0 ? back : undefined}
            value={draft.answers[step.question.id] ?? ""}
            onChange={(value) => update({ answers: { ...draft.answers, [step.question.id]: value } })}
            onNext={next}
          >
            {service?.category === "skin" && step.question.id === "notes" && <SkinProductNote products={skinProducts} className="mt-5" />}
          </QuestionStep>
        )}

        {step.id === "addons" && service && (
          <>
            <StepTitle
              ref={headingRef}
              title={`Add anything to your ${service.name}?`}
              help="Add-ons are done in the same visit. Tick any you'd like, or skip."
            />
            <div className="grid gap-3">
              {addOnChoices.map((a) => {
                const on = (draft.addOns ?? []).includes(a.slug);
                return (
                  <label
                    key={a.slug}
                    className={`flex cursor-pointer items-start gap-4 rounded-lg border p-3 transition-colors hover:border-forest ${on ? "border-forest bg-mist" : "border-line bg-white"}`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) =>
                        update({ addOns: e.target.checked ? [...(draft.addOns ?? []), a.slug] : (draft.addOns ?? []).filter((x) => x !== a.slug) })
                      }
                      className="mt-1 size-5 shrink-0 accent-forest"
                    />
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-md">
                      <Image src={a.image} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-sans text-[16px] font-bold text-ink">{a.name}</span>
                        <ServiceBadges slug={a.slug} />
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-ink/70">{a.shortNote}</span>
                      <span className="mt-0.5 block text-[13px] font-semibold text-forest">{a.priceGuide}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <NavRow onBack={stepIndex > 0 ? back : undefined} onNext={next} nextLabel={chosenAddOns.length ? "Continue" : "Skip"} />
          </>
        )}

        {step.id === "date" && (
          <>
            <StepTitle
              ref={headingRef}
              title={isBridal ? (service?.slug === "bridal-trial" ? "When would you like your trial?" : "What is your wedding date?") : isOnline ? "Which day suits you for the call?" : "Which day would you like to come in?"}
              help={isBridal || isOnline ? undefined : `We are open ${openDays.join(", ").replace(/, ([^,]*)$/, " and $1")}.`}
            />
            <input
              type="date"
              min={localToday()}
              value={draft.date}
              onChange={(e) => update({ date: e.target.value })}
              aria-label="Date"
              className="w-full rounded-md border border-line bg-white px-4 py-3.5 text-[17px] focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25 sm:max-w-xs"
            />
            {draft.date && <p className="mt-2 text-[15px] font-semibold text-forest">{prettyDate(draft.date)}</p>}
            {(() => {
              const message = draft.date ? dayOffMessage(draft.date, closedDays, localToday()) : null;
              if (message) {
                return (
                  <p role="status" className="mt-3 rounded-lg border border-gold/60 bg-gold/15 px-4 py-3 text-[15px] leading-relaxed text-gold-ink">
                    {message}
                  </p>
                );
              }
              const breaks = upcomingDaysOff(localToday());
              return breaks.length ? (
                <p className="mt-3 rounded-lg bg-mist px-4 py-3 text-[14px] leading-relaxed text-ink/80">
                  Holiday hours: we&apos;re closed on {describeDaysOff(breaks)}. Every other open day is available as usual.
                </p>
              ) : null;
            })()}
            <p className="mt-4 text-[14px] text-ink/75">
              Not sure of your day or time?{" "}
              <Link href={`/book/waitlist${service ? `?service=${service.slug}` : ""}`} className="font-bold text-forest underline-offset-4 hover:underline">
                Join the waiting list
              </Link>{" "}
              and we&apos;ll text you when a slot opens.
            </p>
            <NavRow
              onBack={stepIndex > 0 ? back : undefined}
              onNext={() => {
                if (!draft.date) return setError("Please choose a date.");
                if (draft.date < localToday()) return setError("Please choose a date from today onwards.");
                // The gentle holiday message is already showing under the date.
                if (dayOffMessage(draft.date, closedDays, localToday())) return;
                if (!isBridal && !isOnline && isClosedDay(draft.date, closedDays))
                  return setError(`We are closed on ${closedDays.map((d) => `${d}s`).join(" and ")}. Please choose another day.`);
                next();
              }}
            />
          </>
        )}

        {step.id === "time" && (
          <>
            <StepTitle
              ref={headingRef}
              title={isBridal ? "When should we start your makeup?" : "What time works best?"}
              help={isBridal ? "Early-morning appointments before 6:00 AM are GHS 150 extra." : "Appointments start at these times."}
            />
            <OptionGrid
              options={(isBridal ? BRIDAL_TIMES : BOOKING_TIMES).map((value) => ({ value }))}
              value={draft.time}
              onPick={(time) => {
                update({ time });
                next();
              }}
            />
            <NavRow onBack={stepIndex > 0 ? back : undefined} />
          </>
        )}

        {step.id === "visit" && (
          <>
            <StepTitle ref={headingRef} title="Have you visited us before?" />
            <OptionGrid
              options={CLIENT_STATUS.map((value) => ({ value }))}
              value={draft.clientStatus}
              onPick={(clientStatus) => {
                update({ clientStatus });
                next();
              }}
            />
            <NavRow onBack={stepIndex > 0 ? back : undefined} />
          </>
        )}

        {step.id === "referral" && (
          <>
            <StepTitle ref={headingRef} title="How did you hear about us?" help="Optional, but it helps us a lot." />
            <OptionGrid
              options={REFERRAL_SOURCES.map((value) => ({ value }))}
              value={draft.referralSource}
              onPick={(referralSource) => {
                update({ referralSource });
                if (referralSource !== "Friend / Referral") next();
              }}
            />
            {draft.referralSource === "Friend / Referral" && (
              <div className="mt-4 grid gap-3 rounded-lg bg-mist p-4 sm:grid-cols-2">
                <p className="text-[14px] leading-snug text-ink/80 sm:col-span-2">
                  Your friend earns a star when you complete your visit; 10 stars earn them a free Aphogee Protein treatment.
                </p>
                <label className="block">
                  <span className="mb-1.5 block text-[14px] font-semibold">Friend&apos;s name</span>
                  <input
                    value={draft.referredBy}
                    onChange={(e) => update({ referredBy: e.target.value })}
                    maxLength={120}
                    className="w-full rounded-md border border-line bg-white px-4 py-3 text-[16px] focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[14px] font-semibold">Friend&apos;s phone number</span>
                  <input
                    value={draft.referrerPhone}
                    onChange={(e) => update({ referrerPhone: e.target.value })}
                    type="tel"
                    maxLength={40}
                    placeholder="024 123 4567"
                    className="w-full rounded-md border border-line bg-white px-4 py-3 text-[16px] focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25"
                  />
                </label>
              </div>
            )}
            <NavRow onBack={stepIndex > 0 ? back : undefined} onNext={next} nextLabel={draft.referralSource ? "Continue" : "Skip"} />
          </>
        )}

        {step.id === "contact" && (
          <>
            <StepTitle ref={headingRef} title="Your details" help="So our front desk can confirm your booking." />
            <div className="grid gap-4">
              <Field label="Full name" required>
                <input value={draft.fullName} onChange={(e) => update({ fullName: e.target.value })} autoComplete="name" maxLength={120} placeholder="e.g. Ama Mensah" className={fieldClass} />
              </Field>
              <Field label="Phone / WhatsApp number" required>
                <input value={draft.phone} onChange={(e) => update({ phone: e.target.value })} type="tel" autoComplete="tel" maxLength={40} placeholder="e.g. 024 123 4567" className={fieldClass} />
              </Field>
              <Field label="Email" hint="Optional. For your payment receipt and an email copy of your confirmation.">
                <input value={draft.email} onChange={(e) => update({ email: e.target.value })} type="email" autoComplete="email" maxLength={254} placeholder="e.g. ama@example.com" className={fieldClass} />
              </Field>
            </div>
            <NavRow
              onBack={stepIndex > 0 ? back : undefined}
              onNext={() => {
                if (draft.fullName.trim().length < 2) return setError("Please enter your name.");
                if (draft.phone.replace(/\D/g, "").length < 9) return setError("Please enter a phone number we can reach you on.");
                if (draft.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) return setError("That email address doesn't look right.");
                next();
              }}
              nextLabel="Review My Booking"
            />
          </>
        )}

        {step.id === "review" && service && (
          <>
            <StepTitle ref={headingRef} title="Review & pay" help="Check your details, then pay to confirm your booking." />
            <dl className="divide-y divide-line rounded-lg border border-line">
              <ReviewRow label="Service" value={service.name} onEdit={lockedService ? undefined : () => goTo("service")} />
              {questionsFor(service, draft.answers, styles).map((q) =>
                draft.answers[q.id] ? <ReviewRow key={q.id} label={q.label} value={q.id === "style" ? styleLabel(draft.answers.style, styles) : draft.answers[q.id]} onEdit={() => goTo(`q:${q.id}`)} /> : null,
              )}
              {chosenAddOns.length > 0 && <ReviewRow label="Add-ons" value={chosenAddOns.map(addOnLabel).join(", ")} onEdit={() => goTo("addons")} />}
              {chosenAddOns.some((a) => isFirstVisitFree(a.slug)) && (
                <ReviewRow label="First visit?" value={draft.clientStatus || "Not answered"} onEdit={() => goTo("visit")} />
              )}
              <ReviewRow label="Date" value={prettyDate(draft.date)} onEdit={() => goTo("date")} />
              <ReviewRow label="Time" value={draft.time} onEdit={() => goTo("time")} />
              <ReviewRow label="Name" value={draft.fullName} onEdit={() => goTo("contact")} />
              <ReviewRow label="Phone" value={draft.phone} onEdit={() => goTo("contact")} />
              {draft.email && <ReviewRow label="Email" value={draft.email} onEdit={() => goTo("contact")} />}
            </dl>

            <div className="mt-6 rounded-lg bg-mist p-4">
              {discountPercent > 0 && promo && (
                <p className="mb-3 rounded-md bg-gold/20 px-3 py-2 text-[14px] font-semibold text-gold-ink">
                  🎉 {promo.name}: {discountPercent}% off this booking. It stays on any services you add later.
                </p>
              )}
              <FeeBreakdown
                label={
                  payInFull
                    ? `Full price${discountPercent ? ` (${discountPercent}% off)` : ""}`
                    : `Deposit to secure your booking (50%${discountPercent ? `, ${discountPercent}% off` : ""})`
                }
                base={amountDue}
              />
              {!payInFull && <p className="mt-3 text-[13px] text-ink/65">The balance is paid at the studio after your service.</p>}
              {chosenAddOns.some((a) => isFirstVisitFree(a.slug)) && (
                <p className="mt-2 text-[13px] leading-snug text-ink/80">
                  {firstVisit
                    ? "Your trim is free as a first-time visitor. We confirm it from your phone number at the studio."
                    : "Trimming is free on a first visit only, so it is paid at the studio. Nothing extra is charged online for it."}
                </p>
              )}
              {stylingOffered && <p className="mt-2 text-[13px] font-semibold leading-snug text-ink/80">{HAIR_CHARGE_NOTE}</p>}
              {service.category === "skin" && (
                <p className="mt-2 text-[13px] leading-snug text-ink/80">
                  This payment is for your consultation. Any products our pharmacist recommends are optional and paid for separately.
                </p>
              )}
              <p className="mt-2 flex gap-1.5 text-[12px] leading-snug text-ink/65">
                <span aria-hidden>ⓘ</span>
                {PAYSTACK_FEE_NOTE}
              </p>
            </div>
            <div className="mt-4">
              <ConsentBox id="booking-consent" checked={agreed} onChange={setAgreed}>
                I agree to the <LegalLink href="/terms">Terms</LegalLink> and <LegalLink href="/privacy">Privacy Policy</LegalLink>, and to
                receive booking messages by SMS and email. I understand the {payInFull ? "payment" : "deposit"} is{" "}
                <LegalLink href="/refunds">not refunded</LegalLink>, but can be moved to a new date if I tell the salon at least 24 hours before.
              </ConsentBox>
            </div>
            <div className="mt-4 grid gap-3">
              <button
                type="button"
                onClick={payDeposit}
                disabled={submitting || !agreed}
                aria-busy={submitting || undefined}
                data-state={error ? "error" : undefined}
                className="btn-primary w-full py-4 text-[16px]"
              >
                {submitting ? "Opening secure checkout…" : `Pay ${formatGhs(chargeFor(amountDue).totalPesewas / 100)} & Confirm Booking`}
              </button>
              <p className="text-center text-[13px] leading-relaxed text-ink/65">
                Paid securely through Paystack by Mobile Money or card. Your booking is confirmed as soon as payment goes through
                {payInFull ? ", and your consultation form and guides open straight away." : "."}
              </p>
              <a
                href={whatsappHref(contact, "Hello Lovely Fobie, I need help with booking.")}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-auto inline-flex items-center gap-2 text-[14px] font-bold text-forest hover:underline"
              >
                <WhatsAppIcon width={16} height={16} /> Need help? Chat with us on WhatsApp
              </a>
            </div>
            <NavRow onBack={stepIndex > 0 ? back : undefined} />
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-md border border-[#d93333]/30 bg-[#fceeee] px-4 py-3 text-[14px] text-[#a12626]">
            {error}
          </p>
        )}
      </section>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */

const NOT_SURE_MESSAGE = "Hello Lovely Fobie, I'm not sure which service I need. Can you help me choose?";

/**
 * "I'm not sure what I need": for new clients who can't tell which service
 * fits. Offers the hair treatment guide, an online hair consultation, a skin
 * consultation, or a WhatsApp question to the team. Choices whose service is
 * hidden are left out.
 */
function NotSureHelper({
  services,
  whatsapp,
  compact = false,
  currentCategory = null,
}: {
  services: BookingService[];
  whatsapp: string;
  compact?: boolean;
  currentCategory?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const has = (slug: string) => services.some((s) => s.slug === slug);
  const hasHair = services.some((s) => s.category === "hair");
  const choices = [
    hasHair && currentCategory !== "hair" && { href: "/book/hair", title: "Help me choose a hair treatment", hint: "A quick guide matches common hair needs to the right treatment." },
    has("online-hair-consultation") && {
      href: "/book/hair/online-hair-consultation",
      title: "Talk to a hair expert online",
      hint: "A one-to-one call about your hair, with our 3 hair care guides.",
    },
    has("skin-consult") && {
      href: "/book/skin/skin-consult",
      title: "Get advice on my skin",
      hint: "A consultation with our pharmacist about your skin and routine.",
    },
  ].filter((c): c is { href: string; title: string; hint: string } => !!c);

  return (
    <div className={compact ? "mt-5" : "mt-6"}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={
          compact
            ? "inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-forest underline-offset-4 hover:underline"
            : "flex w-full items-center justify-between gap-3 rounded-lg border border-dashed border-forest/50 bg-mist px-4 py-3.5 text-left text-[16px] font-bold text-forest transition-colors hover:border-forest"
        }
      >
        <span>{compact ? "Not sure which one to choose?" : "I'm not sure what I need"}</span>
        <ChevronIcon width={18} height={18} className={`shrink-0 transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      {open && (
        <div className="mt-3 rounded-lg border border-line bg-white p-4">
          <p className="text-[15px] leading-relaxed text-ink/80">No problem. Pick what sounds closest, or ask our team and we&apos;ll help you choose.</p>
          <ul className="mt-3 grid gap-2.5">
            {choices.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="group flex items-center gap-3 rounded-lg border border-line px-4 py-3 transition-colors hover:border-forest hover:bg-mist">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-ink group-hover:text-forest">{c.title}</span>
                    <span className="block text-[13px] leading-snug text-ink/70">{c.hint}</span>
                  </span>
                  <ChevronIcon className="shrink-0 text-forest" />
                </Link>
              </li>
            ))}
            <li>
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-lg bg-forest px-4 py-3 text-white transition-colors hover:bg-forest-deep"
              >
                <WhatsAppIcon width={20} height={20} className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">Ask our team on WhatsApp</span>
                  <span className="block text-[13px] leading-snug text-white/85">Tell us what you&apos;d like, and we&apos;ll suggest the right service.</span>
                </span>
              </a>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

const fieldClass =
  "w-full rounded-md border border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="bg-white p-5 shadow-[0_6px_30px_rgb(61_90_77/0.14)] sm:p-9">{children}</div>
    </div>
  );
}

function StepTitle({ title, help, ref }: { title: string; help?: string; ref: React.Ref<HTMLHeadingElement> }) {
  return (
    <div className="mb-5">
      <h2 ref={ref} tabIndex={-1} className="text-[26px] leading-tight text-forest-deep outline-none sm:text-[30px]">
        {title}
      </h2>
      {help && <p className="mt-1.5 text-[15px] text-ink/70">{help}</p>}
    </div>
  );
}

function OptionGrid({
  options,
  value,
  onPick,
}: {
  options: readonly { value: string; hint?: string }[];
  value: string;
  onPick: (value: string) => void;
}) {
  return (
    <div className={`grid gap-2.5 ${options.length > 3 ? "sm:grid-cols-2" : ""}`}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onPick(o.value)}
            className={`flex min-h-14 items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-all hover:border-forest ${
              active ? "border-forest bg-forest text-white" : "border-line bg-white text-ink hover:bg-mist"
            }`}
          >
            <span>
              <span className="block text-[16px] font-semibold">{o.value}</span>
              {o.hint && <span className={`block text-[13px] ${active ? "text-white/85" : "text-ink/65"}`}>{o.hint}</span>}
            </span>
            <span
              aria-hidden
              className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${active ? "border-white bg-white text-forest" : "border-ink/30"}`}
            >
              {active && <CheckIcon width={12} height={12} strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function QuestionStep({
  question,
  value,
  onChange,
  onNext,
  onBack,
  headingRef,
  children,
}: {
  question: Question;
  value: string;
  onChange: (v: string) => void;
  onNext: () => void;
  onBack?: () => void;
  headingRef: React.Ref<HTMLHeadingElement>;
  /** Extra guidance shown under the answer */
  children?: React.ReactNode;
}) {
  if (question.kind === "choice") {
    return (
      <>
        <StepTitle ref={headingRef} title={question.title} help={question.help} />
        <OptionGrid
          options={question.options}
          value={value}
          onPick={(v) => {
            onChange(v);
            onNext();
          }}
        />
        {children}
        <NavRow onBack={onBack} />
      </>
    );
  }
  return (
    <>
      <StepTitle ref={headingRef} title={question.title} help={question.help ?? "Optional."} />
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        maxLength={500}
        placeholder={question.placeholder}
        aria-label={question.title}
        className={fieldClass}
      />
      {children}
      <NavRow onBack={onBack} onNext={onNext} nextLabel={value.trim() ? "Continue" : "Skip"} />
    </>
  );
}

function NavRow({ onBack, onNext, nextLabel = "Continue" }: { onBack?: () => void; onNext?: () => void; nextLabel?: string }) {
  return (
    <div className="mt-6 flex items-center justify-between gap-3">
      {onBack ? (
        <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1 px-1 text-[15px] font-bold text-ink/70 hover:text-forest">
          <ChevronIcon dir="left" width={18} height={18} /> Back
        </button>
      ) : (
        <span />
      )}
      {onNext && (
        <button type="button" onClick={onNext} className="btn-primary min-w-[150px] px-6 py-3">
          {nextLabel}
        </button>
      )}
    </div>
  );
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14px] font-semibold">
        {label} {required && <span className="text-[#d93333]">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-ink/60">{hint}</span>}
    </label>
  );
}

function ReviewRow({ label, value, onEdit }: { label: string; value: string; onEdit?: () => void }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <dt className="w-28 shrink-0 text-[13px] font-bold text-ink/60">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-[15px]">{value || "—"}</dd>
      {onEdit && (
        <button type="button" onClick={onEdit} className="shrink-0 text-[13px] font-bold text-forest hover:underline">
          Edit
        </button>
      )}
    </div>
  );
}
