import type { Metadata } from "next";
import { EbooksSection } from "@/components/home/ebooks-section";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Online Hair Consultation | Lovely Fobie Glam & Health Consult",
  description:
    "A one-to-one online hair consultation by WhatsApp video, Google Meet or phone, with your consultation form and three Lovely Fobie hair care guides unlocked as soon as you pay.",
};

const STEPS = [
  { title: "Book & pay", body: "Choose WhatsApp video, Google Meet or a phone call and a day that suits you, then pay by Mobile Money or card." },
  { title: "Fill your form & read your guides", body: "Payment unlocks your private page straight away: your consultation form and all three hair care guides." },
  { title: "Talk to our team", body: "We review your form and arrange the call with you, then build a hair plan around your goals." },
];

export default function OnlineConsultationPage() {
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Online Consultation" }]} title="Online Hair Consultation">
        Personal hair advice wherever you are, with our client consultation form and three illustrated hair care guides.
        Everything opens as soon as your payment goes through.
      </PageHeader>

      <section className="px-5 pb-4 lg:px-10">
        <ol className="mx-auto grid max-w-[1100px] gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Reveal order={i} className="h-full bg-mist p-6">
                <span className="flex size-9 items-center justify-center rounded-full bg-forest text-[15px] font-bold text-white">{i + 1}</span>
                <h2 className="mt-4 text-[22px] leading-tight">{s.title}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{s.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <EbooksSection heading={false} />
    </>
  );
}
