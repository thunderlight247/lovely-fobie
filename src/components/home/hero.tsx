import type React from "react";
import Image from "@/components/ui/image";
import Link from "next/link";
import { Contours, Wave } from "@/components/ui/decor";
import { siteImage } from "@/lib/server/catalog";

/**
 * Reference hero: cut-out group photo over topographic line art on the left,
 * centred headline + gold CTA on the right, forest wave cutting across the bottom.
 */
export async function Hero() {
  const photo = await siteImage("home-hero");
  return (
    <section className="relative overflow-hidden bg-white lg:h-[650px]">
      <div className="relative z-20 px-6 pb-6 pt-10 text-center lg:absolute lg:right-[4%] lg:top-[70px] lg:w-[34%] lg:max-w-[460px] lg:p-0">
        <h1 style={{ "--d": "0.35s" } as React.CSSProperties} className="intro intro-right text-[46px] leading-[1.05] sm:text-[52px] lg:text-[62px] lg:leading-[70px]">
          Where Health Meets Glamour
        </h1>
        <p style={{ "--d": "0.5s" } as React.CSSProperties} className="intro mx-auto mt-6 max-w-[420px] text-[18px] leading-[26px]">
          From PharmD skin consultations to natural hair care and soft glam, Lovely Fobie is where your beauty is
          cared for. Book your visit at Dave Junction, Ho.
        </p>
        <Link href="/contact" style={{ "--d": "0.65s" } as React.CSSProperties} className="intro btn-primary mt-10 w-full max-w-[300px] py-4 text-[17px] tracking-[0.03em]">
          Book An Appointment
        </Link>
      </div>

      <div className="relative h-[430px] sm:h-[520px] lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[66%]">
        <Contours className="intro intro-fade drift absolute -left-10 top-0 h-full w-[112%] object-cover object-left-top [mask-image:linear-gradient(to_right,black_70%,transparent)]" />
        <Image
          src={photo.src}
          alt={photo.alt}
          width={photo.width ?? 1315}
          height={photo.height ?? 1000}
          priority
          sizes="(min-width:1024px) 62vw, 100vw"
          style={{ "--d": "0.1s" } as React.CSSProperties}
          className="intro intro-rise absolute bottom-0 left-1/2 h-[92%] w-auto max-w-none -translate-x-1/2 lg:left-[-1%] lg:h-[96%] lg:translate-x-0"
        />
      </div>

      <Wave shape="hero" className="absolute inset-x-0 bottom-0 z-10 h-[90px] text-forest sm:h-[130px] lg:h-[175px]" />
    </section>
  );
}
