import type { Metadata } from "next";
import { EbooksSection } from "@/components/home/ebooks-section";
import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";

export const metadata: Metadata = {
  title: "Hair Care Guides | Lovely Fobie Glam & Health Consult",
  description:
    "Three illustrated hair care guides by Lovely Fobie: the Healthy Hair Routine, the 30-Day Healthy Hair Challenge and the Haircare Journal, included with an online hair consultation.",
};

const STEPS = [
  { title: "Book your consultation", body: "Choose WhatsApp video, Google Meet or a phone call, and a day that suits you." },
  { title: "Talk to our team", body: "We look at your hair, your routine and your goals, and answer your questions." },
  { title: "Receive your guides", body: "We send you a private link to all three guides to read on your phone or download." },
];

export default function GuidesPage() {
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Hair Care Guides" }]} title="Hair Care Guides">
        Our own illustrated guides turn what we do in the studio into routines you can follow at home. They come with an
        online hair consultation, so your guides match your hair.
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
