import Image from "next/image";
import Link from "next/link";
import { ContourLines, Wave } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-5 pt-10 lg:grid-cols-2 lg:px-10 lg:pt-6">
        {/* Portrait bleeding off the left edge with contour lines behind */}
        <div className="relative order-2 mx-auto aspect-[5/4] w-full max-w-[720px] lg:order-1 lg:-ml-10">
          <ContourLines className="ambient absolute -right-10 -top-16 w-[85%] text-line" />
          <div className="absolute inset-[6%_4%_0_0] overflow-hidden rounded-[58%_42%_46%_54%/52%_48%_52%_48%] shadow-[0_20px_40px_rgb(73_20_80/0.15)]">
            <Image
              src="/images/hair-1.jpg"
              alt="Natural coils styled at the studio"
              fill
              priority
              sizes="(min-width:1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        <Reveal className="order-1 mx-auto max-w-[560px] text-center lg:order-2">
          <p className="eyebrow">PharmD-led beauty · Ho, Ghana</p>
          <h1 className="mt-4 text-[44px] leading-[1.05] sm:text-[52px] lg:text-[62px] lg:leading-[70px]">
            Where Health Meets Timeless Glamour
          </h1>
          <p className="mx-auto mt-5 max-w-[460px] text-[17px] leading-relaxed text-ink/85 sm:text-lg">
            Natural hair care, bridal &amp; soft-glam artistry, and clinical skin consultations at Dave Junction, crafted
            with pharmaceutical precision and gentle beauty rituals.
          </p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <Link href="/contact" className="btn-primary w-full max-w-[300px]">
              Book an Appointment
            </Link>
            <Link href="/services" className="text-[15px] font-semibold underline underline-offset-4 hover:text-plum">
              Explore our services
            </Link>
          </div>
        </Reveal>
      </div>
      <Wave className="relative -mt-10 text-plum sm:-mt-16 lg:-mt-24" />
    </section>
  );
}
