import Link from "next/link";
import { GuideLinkList } from "@/components/admin/guide-link-list";
import { GuideSender } from "@/components/admin/guide-sender";
import { Empty, PageTitle, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { listGuideGrants } from "@/lib/server/guides";

export default async function GuidesAdminPage() {
  await requireStaff();
  const db = getDb()!;
  const [links, consultations] = await Promise.all([
    listGuideGrants(db),
    db
      .prepare(
        `SELECT b.id, b.client_name, b.preferred_date, b.status,
           (SELECT COUNT(*) FROM guide_access g WHERE g.booking_id = b.id AND g.revoked_at IS NULL) AS links
         FROM bookings b WHERE b.service_slug = 'online-hair-consultation' AND b.status IN ('confirmed','completed')
         ORDER BY b.preferred_date DESC LIMIT 30`,
      )
      .all<{ id: number; client_name: string; preferred_date: string | null; status: string; links: number }>(),
  ]);
  const waiting = consultations.results.filter((c) => c.links === 0);

  return (
    <>
      <PageTitle
        title="Hair care guides"
        subtitle="The guides are private. Clients can read them only through a personal link you send after their online consultation."
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr] [&>*]:min-w-0">
        <div className="space-y-5">
          <Panel title="Consultations waiting for guides">
            {waiting.length ? (
              <ul className="divide-y divide-line text-[14px]">
                {waiting.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="block font-semibold">{c.client_name}</span>
                      <span className="text-[12px] text-ink/65">{c.status === "completed" ? "Consultation done" : `Booked for ${c.preferred_date ?? "a date to confirm"}`}</span>
                    </span>
                    <Link href={`/admin/bookings/${c.id}`} className="text-[13px] font-bold text-forest hover:underline">
                      Send guides
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No confirmed consultations are waiting for their guides.</Empty>
            )}
          </Panel>
          <Panel title="Send to someone else">
            <p className="mb-3 text-[14px] text-ink/75">For a client whose consultation is not in Bookings.</p>
            <GuideSender />
          </Panel>
        </div>
        <Panel title="Links sent">
          {links.length ? <GuideLinkList links={links} showClient /> : <Empty>No guide links sent yet.</Empty>}
        </Panel>
      </div>
    </>
  );
}
