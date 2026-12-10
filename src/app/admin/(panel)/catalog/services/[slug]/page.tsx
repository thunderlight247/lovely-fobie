import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteServiceAction, resetCatalogItemAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/admin/forms";
import { PhotoField } from "@/components/admin/photo-field";
import { PageTitle, Panel } from "@/components/admin/ui";
import { serviceSlotId } from "@/lib/image-slots";
import { requireStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { ServiceForm } from "./service-form";
import { isPayInFull } from "@/lib/deposits";

export default async function ServiceEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  await requireStaff("owner");
  const { slug } = await params;
  const { created } = await searchParams;
  const { allTreatments, images, pillars } = await getCatalog();
  const t = allTreatments.find((x) => x.slug === slug);
  if (!t) notFound();
  const slot = serviceSlotId(t.slug);
  const pillar = pillars.find((p) => p.id === t.category);

  return (
    <>
      <Link href="/admin/catalog?tab=services" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All services
      </Link>
      {created && (
        <p className="mb-4 rounded-md bg-tint px-3 py-2 text-[14px] text-forest-deep">
          Service added but hidden. Fill in the details, add a photo, then tick “Show on the website” and save.
        </p>
      )}
      <PageTitle
        title={t.name}
        subtitle={`${pillar?.title ?? t.categoryTitle} · ${t.hidden ? "hidden from the website" : "showing on the website"}`}
        action={
          !t.hidden && (
            <Link href={`/services/${t.category}/${t.slug}`} target="_blank" className="text-[14px] font-bold text-forest hover:underline">
              View on website ↗
            </Link>
          )
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <Panel title="Details">
          <ServiceForm
            v={{
              slug: t.slug,
              name: t.name,
              shortNote: t.shortNote,
              description: t.description,
              duration: t.duration,
              priceGuide: t.priceGuide,
              depositAmount: t.depositAmount,
              basePrice: t.basePrice,
              payInFull: isPayInFull(t.slug),
              benefits: t.benefits,
              steps: t.steps,
              suitableFor: t.suitableFor,
              visible: !t.hidden,
            }}
          />
        </Panel>
        <div className="space-y-5">
          <Panel title="Photo">
            <PhotoField slot={slot} label={t.name} image={images[slot]} />
          </Panel>
          <Panel title={t.custom ? "Delete" : "Undo changes"}>
            {t.custom ? (
              <form action={deleteServiceAction} className="space-y-3">
                <p className="text-[14px] text-ink/75">Deletes this service from the website. Past bookings keep their records.</p>
                <input type="hidden" name="slug" value={t.slug} />
                <SubmitButton variant="danger">Delete Service</SubmitButton>
              </form>
            ) : (
              <form action={resetCatalogItemAction} className="space-y-3">
                <p className="text-[14px] text-ink/75">
                  Puts all the text, price and deposit back to how the website was built. To stop offering it, untick “Show on the website”
                  instead.
                </p>
                <input type="hidden" name="slug" value={t.slug} />
                <input type="hidden" name="kind" value="service" />
                <SubmitButton variant="quiet">Reset To Original</SubmitButton>
              </form>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
