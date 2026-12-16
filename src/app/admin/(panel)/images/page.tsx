import Image from "@/components/ui/image";
import Link from "next/link";
import { resetImageAction } from "@/app/admin/actions";
import { ImageUploader } from "@/components/admin/image-uploader";
import { SubmitButton } from "@/components/admin/forms";
import { PageTitle, Tabs } from "@/components/admin/ui";
import type { ImageSlot } from "@/lib/image-slots";
import { requireStaff } from "@/lib/server/auth";
import { allPhotoSlots, getCatalog } from "@/lib/server/catalog";

const GROUP_ORDER = [
  "Home page",
  "Inside The Studio gallery",
  "Products",
  "Services",
  "Service categories",
  "Hair care guides",
  "Hours, policies & prices",
  "Logo",
];

function groupSlug(group: string) {
  return group.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export default async function ImagesPage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  await requireStaff("owner");
  const { images } = await getCatalog();
  const slots = await allPhotoSlots();
  const groups = GROUP_ORDER.map((g) => ({ name: g, slots: slots.filter((s) => s.group === g) })).filter((g) => g.slots.length);
  const requested = (await searchParams).group;
  const active = groups.find((g) => groupSlug(g.name) === requested) ?? groups[0];
  const changedIn = (g: { slots: ImageSlot[] }) => g.slots.filter((s) => images[s.id]?.custom).length;

  return (
    <>
      <PageTitle
        title="Photos"
        subtitle="Replace any photo on the website. New photos show straight away; “Restore original” brings back the old one."
      />
      <Tabs
        items={groups.map((g) => ({
          href: `/admin/images?group=${groupSlug(g.name)}`,
          label: g.name,
          count: changedIn(g) || undefined,
          active: g === active,
        }))}
      />
      {active.name === "Inside The Studio gallery" && (
        <p className="mb-4 rounded-md bg-tint px-3 py-2 text-[14px] text-forest-deep">
          These are the 5 photos in the home page gallery. To add more photos of your work, sort them into categories or delete them, open{" "}
          <Link href="/admin/gallery" className="font-bold underline">
            Gallery
          </Link>
          .
        </p>
      )}
      {active.name === "Products" && (
        <p className="mb-4 rounded-md bg-tint px-3 py-2 text-[14px] text-forest-deep">
          This is each product&apos;s main photo. To add more photos of a product or delete them, open the product under{" "}
          <Link href="/admin/catalog" className="font-bold underline">
            Prices
          </Link>
          .
        </p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
        {active.slots.map((slot) => {
          const current = images[slot.id];
          return (
            <li key={slot.id} className="flex flex-col rounded-xl bg-white p-4 shadow-[0_2px_12px_rgb(14_85_54/0.07)]">
              <div
                className={`relative aspect-[4/3] overflow-hidden rounded-lg ${
                  slot.cutout ? "bg-[repeating-conic-gradient(#e3efe8_0_25%,#fff_0_50%)] bg-[length:16px_16px]" : "bg-mist"
                }`}
              >
                <Image src={current.src} alt="" fill sizes="(min-width:1280px) 340px, (min-width:640px) 45vw, 90vw" className="object-contain" />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <h2 className="font-sans text-[15px] font-bold leading-snug text-ink">{slot.label}</h2>
                {current.custom && <span className="rounded-full bg-gold/30 px-2 py-0.5 text-[11px] font-bold text-gold-ink">Replaced</span>}
              </div>
              {slot.hint && <p className="mt-1 text-[12px] leading-snug text-ink/65">{slot.hint}</p>}
              <div className="mt-auto flex flex-wrap items-start gap-2 pt-3">
                <ImageUploader slot={slot.id} label={slot.label} defaultAlt={current.alt} cutout={slot.cutout} />
                {current.custom && (
                  <form action={resetImageAction}>
                    <input type="hidden" name="slot" value={slot.id} />
                    <SubmitButton variant="quiet" pendingText="…" className="min-h-10 px-3 text-[13px]">
                      Restore original
                    </SubmitButton>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
