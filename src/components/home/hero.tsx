import Image from "next/image";
import Link from "next/link";
import { Contours, Wave } from "@/components/ui/decor";
import { Reveal } from "@/components/ui/reveal";

/**
 * Reference hero: cut-out group photo over topographic line art on the left,
 * centred headline + gold CTA on the right, plum wave cutting across the bottom.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white lg:h-[650px]">
      <Reveal className="relative z-20 px-6 pb-6 pt-10 text-center lg:absolute lg:right-[4%] lg:top-[70px] lg:w-[34%] lg:max-w-[460px] lg:p-0">
        <h1 className="text-[46px] leading-[1.05] sm:text-[52px] lg:text-[62px] lg:leading-[70px]">
          Where Health Meets Glamour
        </h1>
        <p className="mx-auto mt-6 max-w-[420px] text-[18px] leading-[26px]">
          From PharmD skin consultations to natural hair care and soft glam, Lovely Fobie is where your beauty is
          cared for. Book your visit at Dave Junction, Ho.
        </p>
        <Link href="/contact" className="btn-primary mt-10 w-full max-w-[300px] py-4 text-[17px] tracking-[0.03em]">
          Book An Appointment
        </Link>
      </Reveal>

      <div className="relative h-[430px] sm:h-[520px] lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[66%]">
        <Contours className="absolute -left-10 top-0 h-full w-[112%] object-cover object-left-top [mask-image:linear-gradient(to_right,black_70%,transparent)]" />
        <Image
          src="/images/lf/hero-group.png"
          alt="Lovely Fobie clients showing natural and styled hair"
          width={892}
          height={640}
          priority
          sizes="(min-width:1024px) 62vw, 100vw"
          className="absolute bottom-0 left-1/2 h-[92%] w-auto max-w-none -translate-x-1/2 lg:left-[-1%] lg:h-[96%] lg:translate-x-0"
        />
      </div>

      <Wave shape="hero" className="absolute inset-x-0 bottom-0 z-10 h-[90px] text-plum sm:h-[130px] lg:h-[175px]" />
    </section>
  );
}
