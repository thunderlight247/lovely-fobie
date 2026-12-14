import Link from "next/link";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { AnnouncementForm, ContactForm, GuidesTextForm, HoursForm, PoliciesForm } from "./content-forms";
import { messagingStatus } from "@/lib/server/notify";

export default async function SiteContentPage() {
  await requireStaff("owner");
  const { settings, ebooks } = await getCatalog();
  return (
    <>
      <PageTitle
        title="Site content"
        subtitle={
          <>
            Text and details used across the website. Products, services and prices are under{" "}
            <Link href="/admin/catalog" className="font-bold text-forest hover:underline">
              Prices
            </Link>
            , photos under{" "}
            <Link href="/admin/images" className="font-bold text-forest hover:underline">
              Photos
            </Link>
            .
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <div className="space-y-5">
          <Panel title="Booking messages (SMS & email)">
            {(() => {
              const m = messagingStatus();
              return (
                <ul className="space-y-2 text-[14px]">
                  <li>
                    <b>SMS:</b>{" "}
                    {m.sms ? <span className="text-forest">connected (sender “{m.smsSender}”)</span> : <span className="text-red-700">not set up yet</span>}
                  </li>
                  <li>
                    <b>Email:</b> {m.email ? <span className="text-forest">connected ({m.emailFrom})</span> : <span className="text-red-700">not set up yet</span>}
                  </li>
                  <li className="text-[13px] text-ink/65">
                    Clients get three messages: a confirmation when they pay, a reminder an hour before, and a thank-you (book-again and Google review links) after the visit, only when you approve it on the booking or the Today page. Until a service is connected, each message
                    is listed as “Not sent” on the booking.
                  </li>
                </ul>
              );
            })()}
          </Panel>
          <Panel title="Contact & payment details">
            <p className="mb-4 text-[13px] text-ink/65">Header, footer, contact page, WhatsApp buttons and every booking message.</p>
            <ContactForm v={settings.contact} />
          </Panel>
          <Panel title="Announcement bar">
            <AnnouncementForm v={settings.announcement} />
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Opening hours">
            <HoursForm hours={settings.hours} />
          </Panel>
          <Panel title="Salon policies">
            <p className="mb-3 text-[13px] text-ink/65">Shown in the Policies &amp; Hours section of the home and contact pages.</p>
            <PoliciesForm policies={settings.policies} />
          </Panel>
          <Panel title="Hair guide descriptions">
            <p className="mb-3 text-[13px] text-ink/65">The text on the Hair Guides page. Covers are changed under Photos.</p>
            <GuidesTextForm guides={ebooks.map((b) => ({ slug: b.slug, title: b.title, blurb: b.blurb, inside: b.inside }))} />
          </Panel>
        </div>
      </div>
    </>
  );
}
