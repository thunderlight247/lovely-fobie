import Image from "@/components/ui/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProductAction, resetCatalogItemAction } from "@/app/admin/actions";
import { deleteLibraryPhotoAction } from "@/app/admin/photo-library-actions";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/forms";
import { PhotoAdder } from "@/components/admin/photo-adder";
import { PhotoField } from "@/components/admin/photo-field";
import { PageTitle, Panel } from "@/components/admin/ui";
import { productSlotId } from "@/lib/image-slots";
import { requireStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { MAX_PRODUCT_PHOTOS, getProductPhotos } from "@/lib/server/photo-library";
import { ProductForm } from "./product-form";

export default async function ProductEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  await requireStaff("owner");
  const { slug } = await params;
  const { created } = await searchParams;
  const { allProducts, images } = await getCatalog();
  const p = allProducts.find((x) => x.slug === slug);
  if (!p) notFound();
  const slot = productSlotId(p.slug);
  const more = (await getProductPhotos()).get(p.slug) ?? [];

  return (
    <>
      <Link href="/admin/catalog" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All products
      </Link>
      {created && (
        <p className="mb-4 rounded-md bg-tint px-3 py-2 text-[14px] text-forest-deep">Product added. Now add a photo so it looks its best.</p>
      )}
      <PageTitle
        title={p.name}
        subtitle={p.hidden ? "Hidden from the website" : "Showing on the website"}
        action={
          !p.hidden && (
            <Link href="/products" target="_blank" className="text-[14px] font-bold text-forest hover:underline">
              View on website ↗
            </Link>
          )
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] [&>*]:min-w-0">
        <Panel title="Details">
          <ProductForm
            slug={p.slug}
            name={p.name}
            description={p.description}
            price={p.price}
            inStock={p.inStock !== false}
            featured={!!p.featured}
            visible={!p.hidden}
          />
        </Panel>
        <div className="space-y-5">
          <Panel title="Photo">
            <PhotoField slot={slot} label={p.name} image={images[slot]} square />
          </Panel>
          <Panel title="More photos">
            <p className="mb-3 text-[13px] text-ink/70">
              Extra photos show after the main photo on the shop, so customers can swipe through them. Up to {MAX_PRODUCT_PHOTOS}.
            </p>
            {more.length > 0 && (
              <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {more.map((photo) => (
                  <li key={photo.id} className="space-y-2">
                    <div className="relative aspect-square overflow-hidden rounded-lg bg-mist">
                      <Image src={photo.src} alt="" fill sizes="160px" className="object-contain" />
                    </div>
                    <form action={deleteLibraryPhotoAction}>
                      <input type="hidden" name="id" value={photo.id} />
                      <ConfirmSubmit question="Delete this photo of the product? This cannot be undone." className="w-full">
                        Delete
                      </ConfirmSubmit>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            {more.length < MAX_PRODUCT_PHOTOS ? (
              <PhotoAdder kind="product" product={p.slug} buttonText="Add more photos" />
            ) : (
              <p className="text-[13px] text-ink/70">This product has the most extra photos it can have. Delete one to add another.</p>
            )}
          </Panel>
          <Panel title={p.custom ? "Delete" : "Undo changes"}>
            {p.custom ? (
              <form action={deleteProductAction} className="space-y-3">
                <p className="text-[14px] text-ink/75">Deletes this product and its photo from the website. Past orders keep their records.</p>
                <input type="hidden" name="slug" value={p.slug} />
                <SubmitButton variant="danger">Delete Product</SubmitButton>
              </form>
            ) : (
              <form action={resetCatalogItemAction} className="space-y-3">
                <p className="text-[14px] text-ink/75">
                  Puts the name, description, price, stock and best-seller setting back to how the website was built. To stop selling it,
                  untick “Show on the website” instead.
                </p>
                <input type="hidden" name="slug" value={p.slug} />
                <input type="hidden" name="kind" value="product" />
                <SubmitButton variant="quiet">Reset To Original</SubmitButton>
              </form>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
