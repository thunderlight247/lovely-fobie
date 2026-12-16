import Image from "@/components/ui/image";
import Link from "next/link";
import {
  addGalleryCategoryAction,
  deleteGalleryCategoryAction,
  deleteLibraryPhotoAction,
  renameGalleryCategoryAction,
  updateGalleryPhotoAction,
} from "@/app/admin/photo-library-actions";
import { ActionForm, ConfirmSubmit, SubmitButton } from "@/components/admin/forms";
import { PhotoAdder } from "@/components/admin/photo-adder";
import { inputClass, labelClass } from "@/components/admin/styles";
import { Empty, PageTitle, Panel, Tabs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { getGallery } from "@/lib/server/photo-library";

export default async function GalleryAdminPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await requireStaff("owner");
  const { categories, photos } = await getGallery();
  const requested = (await searchParams).category ?? "all";
  const active = requested === "none" ? "none" : categories.find((c) => String(c.id) === requested) ? Number(requested) : "all";
  const shown = photos.filter((p) => (active === "all" ? true : active === "none" ? p.categoryId === null : p.categoryId === active));
  const countIn = (catId: number | null) => photos.filter((p) => p.categoryId === catId).length;
  const uncategorised = countIn(null);

  return (
    <>
      <PageTitle
        title="Gallery"
        subtitle={
          <>
            Photos of your work for the{" "}
            <Link href="/gallery" target="_blank" className="font-bold text-forest hover:underline">
              Our Work page ↗
            </Link>
            . Add as many as you like, sort them into categories, or delete them. The newest show first. Videos for this page are added on the{" "}
            <Link href="/admin/videos" className="font-bold text-forest hover:underline">
              Videos page
            </Link>
            .
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px] [&>*]:min-w-0">
        <div className="space-y-4">
          <Panel title="Add photos">
            <PhotoAdder kind="gallery" categories={categories} defaultCategory={typeof active === "number" ? active : null} />
          </Panel>

          <Tabs
            items={[
              { href: "/admin/gallery", label: "All", count: photos.length, active: active === "all" },
              ...categories.map((c) => ({
                href: `/admin/gallery?category=${c.id}`,
                label: c.name,
                count: countIn(c.id),
                active: active === c.id,
              })),
              ...(uncategorised ? [{ href: "/admin/gallery?category=none", label: "No category", count: uncategorised, active: active === "none" }] : []),
            ]}
          />

          {shown.length === 0 ? (
            <Empty>
              {photos.length === 0
                ? "No gallery photos yet. Add some above and they show on the Our Work page straight away."
                : "No photos in this category yet."}
            </Empty>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
              {shown.map((photo) => (
                <li key={photo.id} className="flex flex-col rounded-xl bg-white p-3 shadow-[0_2px_12px_rgb(14_85_54/0.07)]">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-mist">
                    <Image src={photo.src} alt="" fill sizes="(min-width:1280px) 260px, (min-width:640px) 45vw, 90vw" className="object-cover" />
                  </div>
                  <ActionForm action={updateGalleryPhotoAction} className="mt-3 space-y-2">
                    <input type="hidden" name="id" value={photo.id} />
                    <div>
                      <label htmlFor={`cat-${photo.id}`} className={labelClass}>
                        Category
                      </label>
                      <select id={`cat-${photo.id}`} name="category" defaultValue={photo.categoryId ?? ""} className={inputClass}>
                        <option value="">No category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`alt-${photo.id}`} className={labelClass}>
                        Short description
                      </label>
                      <input id={`alt-${photo.id}`} name="alt" defaultValue={photo.alt} maxLength={200} className={inputClass} />
                    </div>
                    <SubmitButton variant="quiet" className="min-h-10 w-full text-[13px]">
                      Save
                    </SubmitButton>
                  </ActionForm>
                  <form action={deleteLibraryPhotoAction} className="mt-2">
                    <input type="hidden" name="id" value={photo.id} />
                    <ConfirmSubmit question="Delete this photo from the gallery? This cannot be undone." className="w-full">
                      Delete photo
                    </ConfirmSubmit>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Panel title="Categories">
          <p className="mb-3 text-[13px] text-ink/70">
            Visitors can filter the Our Work page by these. Deleting a category keeps its photos, with no category.
          </p>
          <ul className="space-y-3">
            {categories.map((c) => (
              <li key={c.id} className="rounded-lg border border-line p-3">
                <ActionForm action={renameGalleryCategoryAction} className="flex gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  <label htmlFor={`name-${c.id}`} className="sr-only">
                    Category name
                  </label>
                  <input id={`name-${c.id}`} name="name" defaultValue={c.name} maxLength={40} required className={inputClass} />
                  <SubmitButton variant="quiet" className="min-h-10 shrink-0 px-3 text-[13px]">
                    Rename
                  </SubmitButton>
                </ActionForm>
                <form action={deleteGalleryCategoryAction} className="mt-2 flex items-center justify-between gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  <span className="text-[12px] text-ink/60">
                    {countIn(c.id)} photo{countIn(c.id) === 1 ? "" : "s"}
                  </span>
                  <ConfirmSubmit question={`Delete the category “${c.name}”? Its photos stay in the gallery with no category.`}>
                    Delete category
                  </ConfirmSubmit>
                </form>
              </li>
            ))}
          </ul>
          <ActionForm action={addGalleryCategoryAction} className="mt-4 space-y-2">
            <label htmlFor="new-category" className={labelClass}>
              New category
            </label>
            <div className="flex gap-2">
              <input id="new-category" name="name" maxLength={40} required placeholder="e.g. Braids" className={inputClass} />
              <SubmitButton className="min-h-10 shrink-0 px-3 text-[13px]">Add</SubmitButton>
            </div>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
