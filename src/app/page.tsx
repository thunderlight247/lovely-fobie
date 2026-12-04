import Image from "next/image";
import Link from "next/link";
import { WHATSAPP_URL } from "@/lib/site";
import { Hero } from "@/components/home/hero";
import { PillarsBand } from "@/components/home/pillars-band";
import { SignatureTreatments } from "@/components/home/signature-treatments";
import { ConsultFeature } from "@/components/home/consult-feature";
import { BookingPaths } from "@/components/home/booking-paths";
import { StudioInfoCards } from "@/components/studio-info";
import { ContourLines, Wave } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";

export default function HomePage() {
  return (
    <>
      <Hero />
      <PillarsBand />
      <SignatureTreatments />
      <ConsultFeature />
      <BookingPaths />

      {/* Plum band: hours + policy */}
      <section id="policy" className="scroll-mt-20 bg-mist">
        <Wave className="-mb-px text-plum" />
        <div className="bg-plum px-5 py-14 lg:px-10 lg:py-16">
          <Reveal>
            <h2 className="section-title text-center text-white">Studio Policies &amp; Hours</h2>
            <p className="mx-auto mt-4 max-w-xl text-center leading-relaxed text-white/85">
              We work by scheduled reservation so every client gets undivided attention and pharmaceutical-grade care.
            </p>
          </Reveal>
          <div className="mt-10">
            <StudioInfoCards />
          </div>
        </div>
        <Wave flip className="-mt-px bg-white text-plum" />
      </section>

      {/* Closing CTA with portrait, mirrors the founder block layout */}
      <section className="overflow-hidden bg-white px-5 pb-20 pt-10 lg:px-10">
        <div className="mx-auto grid max-w-[1300px] items-center gap-10 lg:grid-cols-2">
          <Reveal className="text-center">
            <p className="eyebrow">Your private beauty &amp; health sanctuary</p>
            <h2 className="section-title mt-3">Ready For Your Hair, Skin Or Glam Transformation?</h2>
            <p className="mx-auto mt-5 max-w-lg leading-relaxed text-ink/85">
              <strong>Personal consultations, dedicated sessions.</strong> Book a slot online or send a quick message to
              our front desk at Dave Junction, Ho.
            </p>
            <div className="mt-8 flex flex-col items-center gap-4">
              <Link href="/contact" className="btn-primary w-full max-w-[300px]">
                Book An Appointment
              </Link>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] font-semibold underline underline-offset-4 hover:text-plum"
              >
                Chat with the front desk
              </a>
            </div>
          </Reveal>
          <div className="relative mx-auto aspect-square w-full max-w-[520px]">
            <ContourLines className="ambient absolute -left-10 top-0 w-full text-plum/25" />
            <div className="absolute inset-[8%] overflow-hidden rounded-[46%_54%_42%_58%/55%_45%_55%_45%]">
              <Image src="/images/makeup-1.jpg" alt="Soft glam makeup finish" fill sizes="(min-width:1024px) 520px, 90vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
