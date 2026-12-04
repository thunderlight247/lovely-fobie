import { TREATMENTS } from "@/lib/site";
import { Carousel } from "@/components/ui/carousel";
import { Reveal } from "@/components/ui/reveal";
import { TreatmentCard } from "@/components/ui/treatment-card";

export function SignatureTreatments() {
  return (
    <section className="bg-white px-5 py-14 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1300px]">
        <Reveal>
          <h2 className="section-title text-center text-plum">Signature Treatments</h2>
        </Reveal>
        <div className="mt-10">
          <Carousel label="Signature treatments">
            {TREATMENTS.map((t) => (
              <TreatmentCard key={t.slug} treatment={t} />
            ))}
          </Carousel>
        </div>
      </div>
    </section>
  );
}
