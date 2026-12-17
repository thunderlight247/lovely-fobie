import type { Metadata } from "next";
import Link from "next/link";
import Image from "@/components/ui/image";
import { PageHeader } from "@/components/ui/page-header";
import { DEFAULT_BOOKING_TEXT, whatsappHref } from "@/lib/site-settings";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";
import { findGuideGrant, recordGuideOpen } from "@/lib/server/guides";
import { ConsultationForm } from "@/components/booking/consultation-form";
import type { ConsultationAnswers } from "@/lib/consultation-form";
import { MAIN_HOME_PATH } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Your Online Consultation | Lovely Fobie",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

/** A client's private page for the three guides, reached from the link the studio sends. */
export default async function GuideAccessPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDb();
  const grant = db ? await findGuideGrant(db, token) : null;

  if (!grant) {
    return (
      <>
        <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Online Consultation", href: "/online-consultation" }]} title="Link Not Active">
          This guide link has expired or was replaced. Message us on WhatsApp and we will send you a new one.
        </PageHeader>
        <div className="px-5 pb-16 text-center">
          <a href={whatsappHref((await getCatalog()).settings.contact, DEFAULT_BOOKING_TEXT)} target="_blank" rel="noopener noreferrer" className="btn-primary px-8 py-3.5">
            Message Us On WhatsApp
          </a>
        </div>
      </>
    );
  }

  await recordGuideOpen(db!, grant.id).catch(() => {});
  const { ebooks } = await getCatalog();
  const firstName = grant.client_name.split(" ")[0];
  const saved = await db!
    .prepare("SELECT answers FROM consultation_forms WHERE grant_id = ?")
    .bind(grant.id)
    .first<{ answers: string }>();
  const booking = grant.booking_id
    ? await db!.prepare("SELECT preferred_date, email FROM bookings WHERE id = ?").bind(grant.booking_id).first<{ preferred_date: string | null; email: string | null }>()
    : null;
  let initial: ConsultationAnswers = { fullName: grant.client_name, phone: grant.phone ?? "" };
  if (booking?.preferred_date) initial.visitDate = booking.preferred_date;
  if (booking?.email) initial.email = booking.email;
  if (saved) {
    try {
      initial = JSON.parse(saved.answers) as ConsultationAnswers;
    } catch {
      // keep the prefilled answers
    }
  }

  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: "Your Consultation" }]} title={`Welcome, ${firstName}`}>
        Thank you for booking your online hair consultation. Fill in your consultation form below, then read your three hair
        care guides. Keep this link private; it is just for you.
      </PageHeader>
      <section className="px-5 pb-12 lg:px-10">
        <div className="mx-auto max-w-2xl">
          <h2 className="mb-5 text-[28px] leading-tight sm:text-[32px]">
            <span className="text-ink/45">Step 1.</span> Your consultation form
          </h2>
          <ConsultationForm token={token} initial={initial} submitted={!!saved} />
        </div>
      </section>
      <section className="bg-mist px-5 py-14 lg:px-10">
        <h2 className="mb-10 text-center text-[28px] leading-tight sm:text-[32px]">
          <span className="text-ink/45">Step 2.</span> Your hair care guides
        </h2>
        <ul className="mx-auto grid max-w-[1100px] gap-10 md:grid-cols-3">
          {ebooks.map((book) => (
            <li key={book.slug} className="flex flex-col items-center text-center">
              <a href={`/guides/file/${token}/${book.slug}`} target="_blank" rel="noopener noreferrer" className="block w-[210px] transition-transform hover:-translate-y-1">
                <Image
                  src={book.cover}
                  alt={`Cover of ${book.title}`}
                  width={700}
                  height={962}
                  sizes="210px"
                  className="rounded-[3px] shadow-[0_14px_30px_rgb(15_59_39/0.25)] ring-1 ring-black/5"
                />
              </a>
              <h2 className="mt-6 text-[22px] leading-tight">{book.title}</h2>
              <p className="mt-1 text-[12px] font-bold uppercase tracking-[0.1em] text-ink/55">{book.pages} pages · PDF</p>
              <div className="mt-5 flex w-full max-w-[260px] flex-col gap-2.5">
                <a href={`/guides/file/${token}/${book.slug}`} target="_blank" rel="noopener noreferrer" className="btn-primary py-3">
                  Read Now
                </a>
                <a href={`/guides/file/${token}/${book.slug}?download=1`} className="btn-light border border-forest/30 py-3">
                  Download
                </a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-12 max-w-xl text-center text-[14px] text-ink/70">
          Questions about your routine? <Link href="/book" className="font-semibold text-forest underline underline-offset-4">Book a follow-up</Link> or
          message us on WhatsApp.
        </p>
      </section>
    </>
  );
}
