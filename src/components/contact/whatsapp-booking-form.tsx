"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  BOOKING_TIMES,
  HAIR_TYPES,
  HAIR_LENGTHS,
  generateWhatsAppBookingUrl,
  WhatsAppFormPayload,
  type Treatment,
} from "@/lib/site";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";

const fieldClass =
  "w-full rounded-[4px] border border-line bg-white px-4 py-3 text-[15px] text-ink placeholder:text-ink/40 transition-colors focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest";
const labelClass = "mb-1.5 block text-[13px] font-bold uppercase tracking-[0.06em] text-ink";
const hintClass = "mt-1 block text-xs text-ink/60";

function pillClass(active: boolean) {
  return `rounded-[4px] px-2 py-2.5 text-[13px] font-semibold transition-colors ${
    active ? "bg-forest text-white" : "border border-line bg-white text-ink hover:border-forest hover:text-forest"
  }`;
}

const CATEGORY_GROUPS = [
  { id: "hair", label: "Natural Hair Care" },
  { id: "makeup", label: "Makeup Artistry" },
  { id: "skin", label: "Skincare & Consultations" },
] as const;

const CLIENT_STATUS_OPTIONS = ["First-time client", "Returning client"] as const;
const REFERRAL_SOURCES = [
  "Instagram",
  "TikTok",
  "Facebook",
  "Google Search",
  "Friend / Referral",
  "Walk-in / Passing by",
  "Other",
] as const;

/** `treatments` comes from the server so deposits match the dashboard settings. */
export function WhatsAppBookingForm({ treatments }: { treatments: readonly Treatment[] }) {
  const searchParams = useSearchParams();
  const preselectedService = searchParams.get("service") || "";
  const callbackStatus = searchParams.get("status") || "";
  const callbackReference = searchParams.get("reference") || "";

  const [bookingMode, setBookingMode] = useState<"whatsapp" | "paystack">("whatsapp");
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    preferredDate: "",
    preferredTime: "9:00 AM",
    serviceNeeded: preselectedService || treatments[0].name,
    hairType: "Natural",
    hairLength: "Medium",
    preferredStyle: "",
    clientStatus: "First-time client",
    referralSource: "Instagram",
    referredBy: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [depositSuccess, setDepositSuccess] = useState<{
    reference: string;
    amount: number;
    testMode: boolean;
  } | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Restore draft or query parameters
  useEffect(() => {
    if (preselectedService) {
      setFormData((prev) => ({ ...prev, serviceNeeded: preselectedService }));
    }

    if (typeof window !== "undefined") {
      const savedDraft = sessionStorage.getItem("lovely_fobie_booking_draft");
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          setFormData((prev) => ({ ...prev, ...parsed }));
        } catch {
          // ignore error
        }
      }
    }

  }, [preselectedService]);

  // Back from Paystack: only trust the payment once the server has verified it.
  useEffect(() => {
    if (callbackStatus !== "deposit_return" || !callbackReference) return;
    setBookingMode("paystack");
    setIsVerifying(true);
    const controller = new AbortController();
    fetch(`/api/verify-transaction?reference=${encodeURIComponent(callbackReference)}`, { signal: controller.signal })
      .then(async (res) => {
        const data = (await res.json()) as {
          verified?: boolean;
          reference: string;
          amount: number;
          test_mode: boolean;
          service?: string | null;
          status?: string;
          error?: string;
        };
        if (data.verified) {
          setDepositSuccess({ reference: data.reference, amount: data.amount, testMode: data.test_mode });
          const service = data.service;
          if (service) setFormData((prev) => ({ ...prev, serviceNeeded: service }));
        } else {
          setErrorMessage(
            data.error ||
              (data.status === "abandoned"
                ? "The deposit was not completed. You can try again or book on WhatsApp."
                : "We could not confirm this deposit. If you were charged, send your reference to the front desk on WhatsApp."),
          );
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMessage("We could not check your deposit right now. Please refresh the page to try again.");
      })
      .finally(() => setIsVerifying(false));
    return () => controller.abort();
  }, [callbackReference, callbackStatus]);

  const todayStr = new Date().toISOString().split("T")[0];

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (typeof window !== "undefined") {
        sessionStorage.setItem("lovely_fobie_booking_draft", JSON.stringify(updated));
      }
      return updated;
    });
  };

  const matchedTreatment =
    treatments.find((t) => t.name === formData.serviceNeeded) ??
    (formData.serviceNeeded.toLowerCase().includes("bridal")
      ? treatments.find((t) => t.slug === "bridal-package")
      : undefined);
  const depositAmount = matchedTreatment?.depositAmount || 50;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Save draft
    if (typeof window !== "undefined") {
      sessionStorage.setItem("lovely_fobie_booking_draft", JSON.stringify(formData));
    }

    // Direct WhatsApp booking flow
    if (bookingMode === "whatsapp") {
      const payload: WhatsAppFormPayload = {
        fullName: formData.fullName,
        phone: formData.phone,
        email: formData.email,
        preferredDate: formData.preferredDate,
        preferredTime: formData.preferredTime,
        serviceNeeded: formData.serviceNeeded,
        hairType: formData.hairType,
        hairLength: formData.hairLength,
        preferredStyle: formData.preferredStyle,
        clientStatus: formData.clientStatus,
        referralSource: formData.referralSource,
        referredBy: formData.referredBy,
      };
      const url = generateWhatsAppBookingUrl(payload);
      // Open WhatsApp first (synchronously, so popup blockers allow it),
      // then copy the request into the studio dashboard in the background.
      window.open(url, "_blank");
      fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
      return;
    }

    // Paystack Sandbox Deposit Flow
    if (bookingMode === "paystack") {
      if (!formData.email) {
        setErrorMessage("Please enter an email address to receive your Paystack deposit receipt.");
        return;
      }

      setIsSubmitting(true);
      try {
        const response = await fetch("/api/initialize-transaction", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.email,
            service: matchedTreatment?.slug,
            details: {
              fullName: formData.fullName,
              phone: formData.phone,
              preferredDate: formData.preferredDate,
              preferredTime: formData.preferredTime,
              hairType: formData.hairType,
              hairLength: formData.hairLength,
              preferredStyle: formData.preferredStyle,
              clientStatus: formData.clientStatus,
              referralSource: formData.referralSource,
              referredBy: formData.referredBy,
            },
          }),
        });

        const data = (await response.json()) as { authorization_url?: string; error?: string };

        if (!response.ok || data.error) {
          throw new Error(data.error || "Could not initiate Paystack sandbox checkout.");
        }

        if (data.authorization_url) {
          window.location.assign(data.authorization_url);
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to initialize Paystack sandbox checkout."
        );
        setIsSubmitting(false);
      }
    }
  };

  const handleFinishWhatsAppWithDeposit = () => {
    if (!depositSuccess) return;
    const payload: WhatsAppFormPayload = {
      fullName: formData.fullName,
      phone: formData.phone,
      email: formData.email,
      preferredDate: formData.preferredDate,
      preferredTime: formData.preferredTime,
      serviceNeeded: formData.serviceNeeded,
      hairType: formData.hairType,
      hairLength: formData.hairLength,
      preferredStyle: formData.preferredStyle,
      clientStatus: formData.clientStatus,
      referralSource: formData.referralSource,
      referredBy: formData.referredBy,
      depositReference: depositSuccess.reference,
    };
    const url = generateWhatsAppBookingUrl(payload);
    window.open(url, "_blank");
  };


  return (
    <div className="mx-auto max-w-3xl">
      <div className="bg-white p-6 shadow-[0_6px_30px_rgb(61_90_77/0.14)] sm:p-10">
        <div className="border-b border-tint pb-6 text-center">
          <h2 className="text-[30px] leading-tight sm:text-[34px]">Reserve Your Session</h2>
          <p className="mx-auto mt-2 max-w-lg text-[15px] leading-relaxed text-ink/80">
            Fill in your preferred details, then book directly on WhatsApp or secure your slot with a test deposit via
            Paystack sandbox.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-1 bg-mist p-1" role="group" aria-label="Booking method">
            {(
              [
                ["whatsapp", "Book on WhatsApp", "Instant"],
                ["paystack", "Paystack Sandbox", "Deposit"],
              ] as const
            ).map(([mode, label, tag]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={bookingMode === mode}
                onClick={() => {
                  setBookingMode(mode);
                  setDepositSuccess(null);
                  setErrorMessage(null);
                }}
                className={`flex flex-col items-center gap-0.5 px-2 py-3 text-sm font-semibold transition-colors sm:flex-row sm:justify-center sm:gap-2 ${
                  bookingMode === mode ? "bg-white text-forest shadow-sm" : "text-ink/70 hover:text-ink"
                }`}
              >
                {label}
                <span className="rounded-[3px] bg-gold/20 px-1.5 text-[11px] font-bold text-gold-ink">{tag}</span>
              </button>
            ))}
          </div>
        </div>

        {isVerifying && (
          <div role="status" className="mt-6 border-l-4 border-gold bg-mist p-5 text-sm">
            Checking your deposit with Paystack…
          </div>
        )}

        {depositSuccess && (
          <div role="status" className="mt-6 flex gap-3 border-l-4 border-forest bg-mist p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-white">
              <CheckIcon width={16} height={16} strokeWidth={2.2} />
            </span>
            <div>
              <h3 className="text-lg text-forest">
                GHS {depositSuccess.amount.toFixed(2)} deposit confirmed{depositSuccess.testMode ? " (test mode)" : ""}
              </h3>
              <p className="mt-1 text-sm">
                Transaction reference: <strong className="font-mono text-forest">{depositSuccess.reference}</strong>
              </p>
              <p className="mt-1 text-sm text-ink/75">
                Paystack has confirmed the payment. Send your complete booking to our front desk on WhatsApp to lock in
                your slot.
              </p>
              <button type="button" onClick={handleFinishWhatsAppWithDeposit} className="btn-primary mt-4 px-5 py-2.5 text-sm">
                <WhatsAppIcon /> Send Confirmed Booking
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <div role="alert" className="mt-6 border border-[#d93333]/30 bg-[#fceeee] p-4 text-sm text-[#a12626]">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="fullName" className={labelClass}>
                Full name <span className="text-[#d93333]">*</span>
              </label>
              <input id="fullName" type="text" name="fullName" required autoComplete="name" placeholder="e.g. Ama Mensah" value={formData.fullName} onChange={handleInputChange} className={fieldClass} />
            </div>
            <div>
              <label htmlFor="phone" className={labelClass}>
                Phone number <span className="text-[#d93333]">*</span>
              </label>
              <input id="phone" type="tel" name="phone" required autoComplete="tel" placeholder="e.g. 024 123 4567" value={formData.phone} onChange={handleInputChange} className={fieldClass} />
            </div>
          </div>

          <div>
            <label htmlFor="email" className={labelClass}>
              Email {bookingMode === "paystack" && <span className="text-[#d93333]">*</span>}
              <span className="ml-1 font-normal normal-case tracking-normal text-ink/60">(booking summary &amp; deposit receipt)</span>
            </label>
            <input id="email" type="email" name="email" required={bookingMode === "paystack"} autoComplete="email" placeholder="e.g. ama@example.com" value={formData.email} onChange={handleInputChange} className={fieldClass} />
          </div>

          <div>
            <label htmlFor="serviceNeeded" className={labelClass}>
              Service / treatment <span className="text-[#d93333]">*</span>
            </label>
            <select id="serviceNeeded" name="serviceNeeded" value={formData.serviceNeeded} onChange={handleInputChange} className={fieldClass}>
              {formData.serviceNeeded && !treatments.some((t) => t.name === formData.serviceNeeded) && (
                <option value={formData.serviceNeeded}>{formData.serviceNeeded}</option>
              )}
              {CATEGORY_GROUPS.map((g) => (
                <optgroup key={g.id} label={g.label}>
                  {treatments.filter((t) => t.category === g.id).map((t) => (
                    <option key={t.slug} value={t.name}>
                      {t.name}{t.duration ? ` (${t.duration})` : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="preferredDate" className={labelClass}>
                Preferred date <span className="text-[#d93333]">*</span>
              </label>
              <input id="preferredDate" type="date" name="preferredDate" min={todayStr} required value={formData.preferredDate} onChange={handleInputChange} className={fieldClass} />
              <span className={hintClass}>Working days: Mon, Tue, Wed, Fri, Sat</span>
            </div>
            <fieldset>
              <legend className={labelClass}>
                Time window <span className="text-[#d93333]">*</span>
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {BOOKING_TIMES.map((time) => (
                  <button key={time} type="button" aria-pressed={formData.preferredTime === time} onClick={() => setFormData((prev) => ({ ...prev, preferredTime: time }))} className={pillClass(formData.preferredTime === time)}>
                    {time}
                  </button>
                ))}
              </div>
              <span className={hintClass}>Studio appointment slots</span>
            </fieldset>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset>
              <legend className={labelClass}>Hair texture</legend>
              <div className="grid grid-cols-2 gap-2">
                {HAIR_TYPES.map((type) => (
                  <button key={type} type="button" aria-pressed={formData.hairType === type} onClick={() => setFormData((prev) => ({ ...prev, hairType: type }))} className={pillClass(formData.hairType === type)}>
                    {type}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className={labelClass}>Hair length</legend>
              <div className="grid grid-cols-3 gap-2">
                {HAIR_LENGTHS.map((len) => (
                  <button key={len} type="button" aria-pressed={formData.hairLength === len} onClick={() => setFormData((prev) => ({ ...prev, hairLength: len }))} className={pillClass(formData.hairLength === len)}>
                    {len}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div>
            <label htmlFor="preferredStyle" className={labelClass}>Specific style or notes</label>
            <input id="preferredStyle" type="text" name="preferredStyle" placeholder="e.g. Chunky twists, steam scalp focus, or bridal theme" value={formData.preferredStyle} onChange={handleInputChange} className={fieldClass} />
            <span className={hintClass}>You can send reference photos on WhatsApp after booking.</span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset>
              <legend className={labelClass}>Visit type</legend>
              <div className="grid grid-cols-2 gap-2">
                {CLIENT_STATUS_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={formData.clientStatus === status}
                    onClick={() => setFormData((prev) => ({ ...prev, clientStatus: status }))}
                    className={pillClass(formData.clientStatus === status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="referralSource" className={labelClass}>How did you hear about us?</label>
              <select
                id="referralSource"
                name="referralSource"
                value={formData.referralSource}
                onChange={handleInputChange}
                className={fieldClass}
              >
                {REFERRAL_SOURCES.map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="referredBy" className={labelClass}>
              Referred by <span className="ml-1 font-normal normal-case tracking-normal text-ink/60">(optional — friend&apos;s name or handle)</span>
            </label>
            <input
              id="referredBy"
              type="text"
              name="referredBy"
              placeholder="e.g. Referred by Ama / saw your reel on Instagram"
              value={formData.referredBy}
              onChange={handleInputChange}
              className={fieldClass}
            />
          </div>

          {bookingMode === "paystack" && (
            <div className="border border-line bg-mist p-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold text-forest">Paystack sandbox deposit</span>
                <span className="rounded-[3px] bg-forest px-2 py-0.5 font-bold text-white">GHS {depositAmount}.00</span>
              </div>
              <p className="mt-2 leading-relaxed text-ink/75">
                Test checkout supports simulated Mobile Money (MTN, Telecel) and card payments. No real funds are taken.
              </p>
            </div>
          )}

          <div className="pt-2">
            {bookingMode === "whatsapp" ? (
              <button type="submit" className="btn-primary w-full py-4">
                <WhatsAppIcon /> Reserve On WhatsApp
              </button>
            ) : (
              <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-4 disabled:cursor-wait disabled:opacity-70">
                {isSubmitting ? "Connecting to Paystack sandbox…" : `Proceed With Paystack Sandbox (GHS ${depositAmount}.00)`}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
