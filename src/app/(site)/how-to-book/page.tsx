import type { Metadata } from "next";
import Link from "next/link";
import Image from "@/components/ui/image";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { getCatalog } from "@/lib/server/catalog";
import { spotVideo } from "@/lib/server/videos";
import { composeMessage } from "@/lib/server/notify";
import { DEFAULT_BOOKING_TEXT, whatsappHref } from "@/lib/site-settings";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "How To Book | Lovely Fobie Glam & Health Consult",
  description: "Step by step: book your appointment on the Lovely Fobie website, pay 50% by Mobile Money or card, and get your confirmation and reminders by SMS.",
};

const STEPS = [
  {
    title: "Choose what you'd like",
    body: "Tap Book in the menu and choose a service area: hair, makeup, bridal, skincare or training. Already on a service page? Tap its Book button and you skip straight to step 3.",
    image: "/images/how-to/step-1.png",
  },
  {
    title: "Pick your service",
    body: "You only see the services in the area you chose, each with its price.",
    image: "/images/how-to/step-2.png",
  },
  {
    title: "Answer a few quick questions",
    body: "One question at a time, just for your service (for example your hair type, or the occasion for your makeup). Tap an answer and the next one appears.",
    image: "/images/how-to/step-3.png",
  },
  {
    title: "Choose your day and time",
    body: "Pick a date when we are open, then a start time.",
    image: "/images/how-to/step-4.png",
  },
  {
    title: "Add your name and phone",
    body: "We send your confirmation and reminders to this number. Email is optional.",
    image: "/images/how-to/step-5.png",
  },
  {
    title: "Check and pay 50%",
    body: "Check your booking, then pay 50% of the price by Mobile Money or card through Paystack (the online consultation is paid in full). For Mobile Money, approve the prompt on your phone. The balance is paid at the studio.",
    image: "/images/how-to/step-6.png",
  },
];

export default async function HowToBookPage() {
  const [{ settings }, walkthrough] = await Promise.all([getCatalog(), spotVideo("how-to-book")]);
  const example = { client_name: "Ama Mensah", service_name: "Scalp Treatment", preferred_date: "2026-12-14", preferred_time: "12:00 PM" };
  const messages = [
    { when: "As soon as you pay", text: composeMessage("confirmation", example, settings.contact).text },
    { when: "An hour before", text: composeMessage("reminder_hour", example, settings.contact).text },
    { when: "After your visit", text: composeMessage("thank_you", example, settings.contact).text },
  ];

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "How To Book" }]} title="How To Book">
        Book your appointment on our website in a few minutes. Pay 50% to secure your slot, and we confirm by SMS and remind you before
        your visit.
      </PageHeader>

      <section className="px-5 pb-10 lg:px-10">
        <div className="mx-auto max-w-[900px] overflow-hidden rounded-[6px] bg-ink shadow-[0_10px_30px_rgb(15_59_39/0.2)]">
          <video
            key={walkthrough?.src ?? "original"}
            src={walkthrough?.src ?? "/videos/how-to-book.mp4"}
            controls
            playsInline
            preload="metadata"
            poster={walkthrough?.poster ?? "/images/how-to/step-1.png"}
            aria-label={walkthrough?.title || "How to book on your phone"}
            className="mx-auto max-h-[640px] w-full bg-ink object-contain"
          />
        </div>
        <p className="mt-3 text-center text-[14px] text-ink/70">A one-minute walk-through of booking on your phone.</p>
      </section>

      <section className="px-5 pb-16 lg:px-10">
        <ol className="mx-auto grid max-w-[1100px] gap-10 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Reveal order={i % 3} className="flex h-full flex-col">
                <div className="relative mx-auto aspect-[390/560] w-full max-w-[300px] overflow-hidden rounded-[18px] border-[6px] border-ink bg-white shadow-lg">
                  <Image src={s.image} alt={`Step ${i + 1}: ${s.title}`} fill sizes="300px" className="object-cover object-top" />
                </div>
                <h2 className="mt-5 text-[22px] leading-tight">
                  <span className="mr-2 inline-flex size-8 items-center justify-center rounded-full bg-forest text-[15px] font-bold text-white">{i + 1}</span>
                  {s.title}
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{s.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-mist px-5 py-16 lg:px-10">
        <div className="mx-auto max-w-[1100px]">
          <Reveal className="text-center">
            <h2 className="section-title">
              <span className="mr-2 inline-flex size-10 items-center justify-center rounded-full bg-forest align-middle text-[18px] font-bold text-white">7</span>
              You&apos;re booked, and we remind you
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed">
              The moment your payment goes through, you see your confirmation and we send it to your phone (and email, if you gave
              one). We remind you an hour before your appointment, and after your visit we send a thank-you. Here are the three messages:
            </p>
          </Reveal>
          <ul className="mt-10 grid gap-5 md:grid-cols-3 [&>*]:min-w-0">
            {messages.map((m) => (
              <li key={m.when} className="rounded-[18px] bg-white p-4 shadow-sm">
                <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-forest">{m.when}</p>
                <p className="mt-3 whitespace-pre-line rounded-2xl rounded-tl-sm bg-tint px-4 py-3 text-[14px] leading-relaxed text-ink [overflow-wrap:anywhere]">{m.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-center text-[13px] text-ink/60">Example messages for an example booking.</p>
        </div>
      </section>

      <section className="px-5 py-16 lg:px-10">
        <div className="mx-auto grid max-w-[1000px] gap-6 md:grid-cols-2">
          {[
            ["Booking an online consultation?", "Pay the full consultation price and your private page opens straight away: fill in your consultation form and read our three hair care guides. We then arrange the call with you."],
            ["How do I pay the balance?", "At the studio after your service, by cash or Mobile Money."],
            ["No email address?", "No problem. Your confirmation and reminders come by SMS to the phone number you give."],
            ["Need to change or cancel?", "Message us on WhatsApp with your name and booking date, and our team will help."],
            ["Not sure of your day or time?", "Join our waiting list from the booking page. We text you when a slot opens up from a cancellation."],
            ["Referred by a friend?", "Give their name and phone when you book. They earn a star when you complete your visit, and 10 stars earn them a free Aphogee Protein treatment."],
          ].map(([q, a]) => (
            <div key={q} className="flex gap-3 rounded-[6px] border border-line p-5">
              <CheckIcon width={20} height={20} className="mt-0.5 shrink-0 text-forest" strokeWidth={2.4} />
              <div>
                <h3 className="font-sans text-[16px] font-bold">{q}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink/80">{a}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/book" className="btn-primary w-full max-w-[280px] py-4">
            Book Now
          </Link>
          <a href={whatsappHref(settings.contact, DEFAULT_BOOKING_TEXT)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-3 font-bold text-forest hover:underline">
            <WhatsAppIcon width={18} height={18} /> Questions? Chat with us
          </a>
        </div>
      </section>
    </>
  );
}
