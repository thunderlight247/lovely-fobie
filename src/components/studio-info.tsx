import Image from "@/components/ui/image";
import { getCatalog, siteImage } from "@/lib/server/catalog";
import Link from "next/link";
import { BOOKING_TIMES } from "@/lib/site";
import { CheckIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";

/** Hours + policy as two white cards; used on forest (home) and white (contact). */
export async function StudioInfoCards({ showCta = true }: { showCta?: boolean }) {
  const [hours, policy, { settings }] = await Promise.all([siteImage("info-hours"), siteImage("info-policy"), getCatalog()]);
  return (
    <div className="mx-auto grid max-w-[1200px] gap-6 md:grid-cols-2">
      <Reveal className="h-full">
        <article id="hours" className="flex h-full scroll-mt-24 flex-col bg-white p-6 text-ink shadow-xl sm:p-8">
          <div className="relative -mx-6 -mt-6 mb-8 aspect-[16/5] overflow-hidden sm:-mx-8 sm:-mt-8">
            <Image src={hours.src} alt={hours.alt} fill sizes="(min-width:768px) 560px, 100vw" className="settle object-cover" />
          </div>
          <h3 className="text-center text-[30px] sm:text-[34px]">Studio Hours</h3>
          <p className="mt-1 text-center text-sm text-ink/70">{settings.contact.address}</p>
          <table className="mt-6 w-full text-[15px]">
            <tbody>
              {settings.hours.map((h) => (
                <tr key={h.day} className="border-b border-tint last:border-0">
                  <th scope="row" className="py-2.5 text-left font-medium">{h.day}</th>
                  <td className={`py-2.5 text-right font-semibold ${h.closed ? "text-ink/45" : "text-forest"}`}>{h.hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-6 bg-mist p-4 text-center">
            <p className="text-sm font-bold">Daily booking slots</p>
            <p className="mt-1 text-sm text-forest">{BOOKING_TIMES.join(" · ")}</p>
          </div>
        </article>
      </Reveal>

      <Reveal order={1} className="h-full">
        <article className="flex h-full flex-col bg-white p-6 text-ink shadow-xl sm:p-8">
          <div className="relative -mx-6 -mt-6 mb-8 aspect-[16/5] overflow-hidden sm:-mx-8 sm:-mt-8">
            <Image src={policy.src} alt={policy.alt} fill sizes="(min-width:768px) 560px, 100vw" className="settle object-cover" />
          </div>
          <h3 className="text-center text-[30px] sm:text-[34px]">Salon Policy</h3>
          <p className="mt-1 text-center text-sm text-ink/70">So every guest gets our full attention</p>
          <ul className="mt-6 space-y-4 text-[15px] leading-relaxed">
            {settings.policies.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-white">
                  <CheckIcon width={14} height={14} strokeWidth={2.2} />
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 bg-mist p-4 text-center text-sm">
            Balance payments: <strong className="text-forest">cash or Mobile Money ({settings.contact.momoNumber})</strong>
          </p>
          {showCta && (
            <div className="mt-auto pt-6 text-center">
              <Link href="/book" className="btn-primary w-full max-w-[300px]">
                Reserve A Time Slot
              </Link>
            </div>
          )}
        </article>
      </Reveal>
    </div>
  );
}
