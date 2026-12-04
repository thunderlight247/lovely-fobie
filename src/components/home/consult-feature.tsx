import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";

/** Mist card: image left, centred copy + CTA right. */
export function ConsultFeature() {
  return (
    <section className="bg-white px-5 pb-16 lg:px-10 lg:pb-24">
      <Reveal className="mx-auto grid max-w-[1200px] items-center gap-8 bg-mist p-5 shadow-[0_6px_24px_rgb(85_85_118/0.12)] sm:p-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="relative aspect-[16/11] overflow-hidden">
          <Image
            src="/images/treatment-consult.jpg"
            alt="A skin health consultation in progress"
            fill
            sizes="(min-width:1024px) 600px, 100vw"
            className="object-cover"
          />
        </div>
        <div className="px-2 pb-4 text-center lg:pb-0">
          <h2 className="text-[30px] leading-tight sm:text-[34px] lg:text-[40px]">
            Skin Health, Guided By A Doctor Of Pharmacy
          </h2>
          <p className="mx-auto mt-4 max-w-md leading-relaxed text-ink/85">
            A one-on-one clinical assessment of your skin barrier, routine and triggers, followed by a written AM/PM
            regimen built around proven actives that are safe for melanin-rich skin.
          </p>
          <Link href="/services/skin/skin-consult" className="btn-primary mt-7 w-full max-w-[300px]">
            Explore The Consultation
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
