"use client";

import { useState } from "react";
import { ConsentBox, LegalLink } from "@/components/legal/consent";

import { CheckIcon } from "@/components/ui/icons";

const input =
  "w-full rounded-md border border-line bg-white px-4 py-3 text-[16px] focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";
const DAYS = ["Monday", "Tuesday", "Wednesday", "Friday", "Saturday"];
const TIMES = ["Any time", "Morning", "Afternoon"];

export function WaitlistForm({ services, initialService }: { services: { slug: string; name: string; group: string }[]; initialService?: string }) {
  const [service, setService] = useState(initialService ?? "");
  const [days, setDays] = useState<string[]>([]);
  const [time, setTime] = useState("Any time");
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const groups = [...new Set(services.map((s) => s.group))];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError(null);
    setState("saving");
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: agreed, name: f.get("name"), phone: f.get("phone"), service, days, time, notes: f.get("notes") }),
    }).catch(() => null);
    const data = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : { error: "Network error. Please try again." };
    if (!res?.ok) {
      setError(data.error || "Could not save. Please try again.");
      setState("idle");
      return;
    }
    setState("done");
  }

  if (state === "done") {
    return (
      <div className="py-6 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-forest text-white">
          <CheckIcon width={28} height={28} strokeWidth={2.2} />
        </span>
        <h2 className="mt-4 text-[28px] leading-tight">You&apos;re on the waiting list</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink/80">
          When a slot opens up (a cancellation or a free time), we&apos;ll text you a link to book it. Slots go to whoever books first.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block">
        <span className="mb-1.5 block text-[15px] font-semibold">Service</span>
        <select required value={service} onChange={(e) => setService(e.target.value)} className={input}>
          <option value="" disabled>
            Choose a service
          </option>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {services
                .filter((s) => s.group === g)
                .map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="mb-1.5 block text-[15px] font-semibold">Which days could work? (leave empty for any day)</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => {
            const on = days.includes(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold ${on ? "border-forest bg-forest text-white" : "border-line bg-white hover:border-forest"}`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 block text-[15px] font-semibold">Time of day</legend>
        <div className="flex flex-wrap gap-2">
          {TIMES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={time === t}
              onClick={() => setTime(t)}
              className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold ${time === t ? "border-forest bg-forest text-white" : "border-line bg-white hover:border-forest"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[15px] font-semibold">Your name</span>
          <input name="name" required maxLength={120} autoComplete="name" className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[15px] font-semibold">Phone (we text you here)</span>
          <input name="phone" type="tel" required maxLength={40} autoComplete="tel" placeholder="024 123 4567" className={input} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[15px] font-semibold">Anything else? (optional)</span>
        <textarea name="notes" rows={2} maxLength={400} className={input} />
      </label>
      {error && <p role="alert" className="rounded-md bg-[#fceeee] px-4 py-3 text-[14px] text-[#a12626]">{error}</p>}
      <ConsentBox id="waitlist-consent" checked={agreed} onChange={setAgreed}>
        I agree that Lovely Fobie may text me about a free slot and keep my details for this, as explained in the{" "}
        <LegalLink href="/privacy">Privacy Policy</LegalLink>.
      </ConsentBox>
      <button
        type="submit"
        disabled={state === "saving" || !agreed}
        aria-busy={state === "saving" || undefined}
        data-state={error ? "error" : undefined}
        className="btn-primary w-full py-4"
      >
        {state === "saving" ? "Saving…" : "Join The Waiting List"}
      </button>
    </form>
  );
}
