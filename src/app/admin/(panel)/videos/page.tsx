import Link from "next/link";
import { deleteVideoAction, updateVideoAction } from "@/app/admin/video-actions";
import { ActionForm, ConfirmSubmit, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";
import { Empty, PageTitle, Panel } from "@/components/admin/ui";
import { VideoAdder } from "@/components/admin/video-adder";
import { VideoSpotFields } from "@/components/admin/video-spot-fields";
import { requireStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { getGallery } from "@/lib/server/photo-library";
import { getVideos } from "@/lib/server/videos";
import { CONSULTATION_SPOT, GALLERY_SPOT, SERVICE_SPOT_PREFIX, VIDEO_SPOTS, serviceSpot } from "@/lib/video-spots";

const megabytes = (n: number | null) => (n ? `${(n / 1024 / 1024).toFixed(1)} MB` : "");

export default async function VideosAdminPage() {
  await requireStaff("owner");
  const [videos, { categories }, { allTreatments }] = await Promise.all([getVideos(), getGallery(), getCatalog()]);
  const services = allTreatments.map((t) => ({ slug: t.slug, name: t.name }));
  const options = { services, categories: categories.map((c) => ({ id: c.id, name: c.name })) };

  const placeOf = (spot: string | null, categoryId: number | null): string => {
    if (spot === CONSULTATION_SPOT) return "Private: for consultation clients";
    if (!spot) return "Not shown yet";
    const fixed = VIDEO_SPOTS.find((s) => s.id === spot);
    if (fixed) return fixed.label;
    if (spot === GALLERY_SPOT) {
      const cat = categories.find((c) => c.id === categoryId);
      return cat ? `Our Work page, ${cat.name}` : "Our Work page";
    }
    const slug = spot.slice(SERVICE_SPOT_PREFIX.length);
    return `Service: ${allTreatments.find((t) => t.slug === slug)?.name ?? slug}`;
  };
  const inSpot = (spot: string) => videos.find((v) => v.spot === spot);
  const serviceRows = allTreatments
    .map((t) => ({ t, mine: inSpot(serviceSpot(t.slug)) }))
    .filter(({ t, mine }) => mine || t.video);
  const onWorkPage = videos.filter((v) => v.spot === GALLERY_SPOT).length;
  const privateCount = videos.filter((v) => v.isPrivate).length;

  return (
    <>
      <PageTitle
        title="Videos"
        subtitle="Upload a video and choose where it shows on the website, or keep it private for online consultation clients. Each website spot holds one video, except the Our Work page, which holds as many as you like."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px] [&>*]:min-w-0">
        <div className="space-y-4">
          <Panel title="Upload a video">
            <VideoAdder options={options} />
            <ul className="mt-4 list-disc space-y-1 pl-5 text-[13px] text-ink/70">
              <li>Up to 200 MB. Clips under 2 minutes load faster for visitors.</li>
              <li>On an iPhone, set Settings › Camera › Formats to Most Compatible before recording, so the video plays on Android phones and computers too.</li>
              <li>Home page studio clips play silently on a loop. The other spots play with sound when tapped.</li>
              <li>On mobile data an upload can take a few minutes. Keep the page open until it says Uploaded.</li>
            </ul>
          </Panel>

          {videos.length === 0 ? (
            <Empty>No videos uploaded yet. The site shows its original videos until you choose one of yours.</Empty>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
              {videos.map((v) => (
                <li key={v.id} className="flex flex-col rounded-xl bg-white p-3 shadow-[0_2px_12px_rgb(14_85_54/0.07)]">
                  <video
                    src={v.src}
                    poster={v.poster ?? undefined}
                    controls
                    playsInline
                    preload={v.poster ? "none" : "metadata"}
                    className="aspect-video w-full rounded-lg bg-ink object-contain"
                  />
                  <p className="mt-2 text-[12px] text-ink/60">
                    <span className={v.spot ? "font-bold text-forest" : ""}>{placeOf(v.spot, v.categoryId)}</span>
                    {v.size ? ` · ${megabytes(v.size)}` : ""}
                  </p>
                  <ActionForm action={updateVideoAction} className="mt-3 space-y-2">
                    <input type="hidden" name="id" value={v.id} />
                    <div>
                      <label htmlFor={`title-${v.id}`} className={labelClass}>
                        Short title
                      </label>
                      <input id={`title-${v.id}`} name="title" defaultValue={v.title} maxLength={120} className={inputClass} />
                    </div>
                    <VideoSpotFields idPrefix={`video-${v.id}`} options={options} spot={v.spot ?? ""} category={v.categoryId} isPrivate={v.isPrivate} />
                    <SubmitButton variant="quiet" className="min-h-10 w-full text-[13px]">
                      Save
                    </SubmitButton>
                  </ActionForm>
                  <form action={deleteVideoAction} className="mt-2">
                    <input type="hidden" name="id" value={v.id} />
                    <ConfirmSubmit
                      question={
                        v.isPrivate
                          ? "Delete this private video? Clients you sent it to can no longer watch it. This cannot be undone."
                          : v.spot && v.spot !== GALLERY_SPOT
                          ? "Delete this video? The site goes back to its original video in that spot. This cannot be undone."
                          : "Delete this video? This cannot be undone."
                      }
                      className="w-full"
                    >
                      Delete video
                    </ConfirmSubmit>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Panel title="Where videos show">
          <p className="mb-3 text-[13px] text-ink/70">
            Choosing a spot that already has one of your videos moves the old one to Not shown yet. Set a video to Not shown yet to bring
            back the original.
          </p>
          <ul className="divide-y divide-line text-[14px]">
            {VIDEO_SPOTS.map((s) => {
              const mine = inSpot(s.id);
              return (
                <li key={s.id} className="py-2">
                  <p className="font-semibold">{s.label}</p>
                  <p className="text-[12px] text-ink/60">
                    {mine ? <span className="font-bold text-forest">Your video{mine.title ? `: ${mine.title}` : ""}</span> : s.fallback ? "Original video" : "None yet"}
                  </p>
                </li>
              );
            })}
            <li className="py-2">
              <p className="font-semibold">
                <Link href="/gallery" target="_blank" className="hover:underline">
                  Our Work page ↗
                </Link>
              </p>
              <p className="text-[12px] text-ink/60">
                {onWorkPage ? `${onWorkPage} of your video${onWorkPage === 1 ? "" : "s"}` : "No videos yet, photos only"}
              </p>
            </li>
            <li className="py-2">
              <p className="font-semibold">Online consultation clients (private)</p>
              <p className="text-[12px] text-ink/60">
                {privateCount ? `${privateCount} private video${privateCount === 1 ? "" : "s"}. Send them from a client's booking.` : "No private videos yet"}
              </p>
            </li>
            {serviceRows.map(({ t, mine }) => (
              <li key={t.slug} className="py-2">
                <p className="font-semibold">Service: {t.name}</p>
                <p className="text-[12px] text-ink/60">
                  {mine ? <span className="font-bold text-forest">Your video{mine.title ? `: ${mine.title}` : ""}</span> : "Original video"}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-ink/60">Any other service page can get a video too: pick it under Where it shows.</p>
        </Panel>
      </div>
    </>
  );
}
