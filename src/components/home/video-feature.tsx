import Link from "next/link";
import { FeatureVideo } from "@/components/ui/video";
import { Reveal } from "@/components/ui/reveal";
import { siteImage } from "@/lib/server/catalog";
import { spotVideo } from "@/lib/server/videos";

/** Mist card with soft shadow: video left, centred copy + gold CTA right. */
export async function VideoFeature() {
  const [cover, mine] = await Promise.all([siteImage("home-video-cover"), spotVideo("home-feature")]);
  return (
    <section className="bg-white px-6 pb-16 lg:px-10 lg:pb-24">
      <Reveal variant="zoom" className="mx-auto grid max-w-[1200px] items-center gap-8 bg-mist p-5 shadow-[0_8px_24px_rgb(0_0_0/0.10)] sm:p-8 lg:grid-cols-[560px_1fr] lg:gap-12 lg:p-[25px]">
        <FeatureVideo
          src={mine?.src ?? "/videos/client-story.mp4"}
          poster={mine?.poster ?? cover.src}
          label={mine?.title || "A client shares her Lovely Fobie experience"}
        />
        <Reveal stagger order={2} className="px-2 pb-6 text-center lg:pb-0">
          <h2 className="mx-auto max-w-[380px] text-[32px] leading-tight sm:text-[40px] lg:leading-[44px]">
            Ready For Your Glow-Up Day?
          </h2>
          <p className="mx-auto mt-4 max-w-[400px] text-[17px] leading-[26px]">
            Every stylist and service at Lovely Fobie is dedicated to caring for your hair and skin. Hear it from our
            clients, then book with confidence knowing you&apos;re in the right hands.
          </p>
          <Link href="/services" className="btn-primary mt-7 w-full max-w-[300px] py-[15px] text-[17px]">
            Explore Our Services
          </Link>
        </Reveal>
      </Reveal>
    </section>
  );
}
