"use client";

import { useState } from "react";
import { ConsentBox, LegalLink } from "@/components/legal/consent";

import { CONSULTATION_INTRO, CONSULTATION_SECTIONS, type ConsultationAnswers, type FormField } from "@/lib/consultation-form";
import { CheckIcon } from "@/components/ui/icons";

const input =
  "w-full rounded-md border border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export function ConsultationForm({ token, initial, submitted }: { token: string; initial: ConsultationAnswers; submitted: boolean }) {
  const [answers, setAnswers] = useState<ConsultationAnswers>(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved">(submitted ? "saved" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(submitted);

  const set = (id: string, value: string | string[]) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    if (state === "saved") setState("idle");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("saving");
    try {
      const res = await fetch("/api/consultation-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, answers, consent: agreed }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not save. Please try again.");
      setState("saved");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Please try again.");
      setState("idle");
    }
  }

  function renderField(f: FormField) {
    const value = answers[f.id];
    const label = (
      <span className="mb-1.5 block text-[15px] font-semibold">
        {f.label} {!f.optional && <span className="text-[#d93333]">*</span>}
      </span>
    );
    if (f.kind === "choice" || f.kind === "multi") {
      const selected = f.kind === "multi" ? (Array.isArray(value) ? value : []) : [value];
      return (
        <fieldset key={f.id}>
          <legend className="contents">{label}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {f.options.map((o) => {
              const on = selected.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    f.kind === "multi" ? set(f.id, on ? selected.filter((x) => x !== o) as string[] : [...(selected as string[]), o]) : set(f.id, o)
                  }
                  className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold transition-colors ${
                    on ? "border-forest bg-forest text-white" : "border-line bg-white text-ink hover:border-forest"
                  }`}
                >
                  {o}
                </button>
              );
            })}
          </div>
          {f.kind === "multi" && <span className="mt-1 block text-[12px] text-ink/55">Choose all that apply.</span>}
        </fieldset>
      );
    }
    return (
      <label key={f.id} className="block">
        {label}
        {f.kind === "longtext" ? (
          <textarea rows={3} maxLength={1500} value={typeof value === "string" ? value : ""} onChange={(e) => set(f.id, e.target.value)} className={input} />
        ) : (
          <input
            type={f.kind === "date" ? "date" : "text"}
            maxLength={200}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => set(f.id, e.target.value)}
            className={input}
          />
        )}
      </label>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      {state === "saved" && (
        <p role="status" className="flex items-center gap-3 rounded-lg border-l-4 border-forest bg-mist px-4 py-3 text-[15px]">
          <CheckIcon width={18} height={18} className="shrink-0 text-forest" strokeWidth={2.4} />
          Your consultation form is saved. Our team will review it and contact you to arrange your consultation. You can update your
          answers below at any time.
        </p>
      )}
      <p className="text-[15px] leading-relaxed text-ink/80">{CONSULTATION_INTRO}</p>
      {CONSULTATION_SECTIONS.map((section, i) => (
        <section key={section.title} className="space-y-5 rounded-xl bg-white p-5 shadow-[0_4px_20px_rgb(61_90_77/0.10)] sm:p-7">
          <h3 className="text-[22px] leading-tight text-forest-deep">
            <span className="text-ink/45">{i + 1}.</span> {section.title}
          </h3>
          {section.fields.map(renderField)}
        </section>
      ))}
      {error && (
        <p role="alert" className="rounded-md border border-[#d93333]/30 bg-[#fceeee] px-4 py-3 text-[14px] text-[#a12626]">
          {error}
        </p>
      )}
      <ConsentBox id="consult-consent" checked={agreed} onChange={setAgreed}>
        I agree that Lovely Fobie may use these answers, including health information, only to prepare and give my consultation, as
        explained in the <LegalLink href="/privacy">Privacy Policy</LegalLink>. The consultation is hair and beauty advice, not a medical
        diagnosis.
      </ConsentBox>
      <button
        type="submit"
        disabled={state === "saving" || !agreed}
        aria-busy={state === "saving" || undefined}
        data-state={state === "saved" ? "success" : error ? "error" : undefined}
        className="btn-primary w-full py-4 text-[16px]"
      >
        {state === "saving" ? "Saving…" : state === "saved" ? "Update My Answers" : "Submit My Consultation Form"}
      </button>
    </form>
  );
}
