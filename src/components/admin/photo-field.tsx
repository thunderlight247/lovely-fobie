import Image from "@/components/ui/image";
import { resetImageAction } from "@/app/admin/actions";
import type { SiteImage } from "@/lib/server/catalog";
import { ImageUploader } from "./image-uploader";
import { SubmitButton } from "./forms";

/** Current photo for a slot, with Replace and (if replaced) Restore original. */
export function PhotoField({ slot, label, image, square = false }: { slot: string; label: string; image: SiteImage; square?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className={`relative w-full shrink-0 overflow-hidden rounded-lg bg-mist sm:w-44 ${square ? "aspect-square" : "aspect-[4/5]"}`}>
        <Image src={image.src} alt="" fill sizes="176px" className={square ? "object-contain" : "object-cover"} />
      </div>
      <div className="space-y-2">
        <p className="text-[13px] text-ink/70">
          {image.custom ? "Your uploaded photo." : "The original photo."} Phone photos are fine: they are resized automatically.
        </p>
        <div className="flex flex-wrap items-start gap-2">
          <ImageUploader slot={slot} label={label} defaultAlt={image.alt} />
          {image.custom && (
            <form action={resetImageAction}>
              <input type="hidden" name="slot" value={slot} />
              <SubmitButton variant="quiet" pendingText="…" className="min-h-10 px-3 text-[13px]">
                Restore original
              </SubmitButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
