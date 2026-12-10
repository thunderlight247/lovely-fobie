import { setWaitlistStatusAction } from "@/app/admin/actions";
import { ContactButtons } from "@/components/admin/booking-card";
import { SubmitButton } from "@/components/admin/forms";
import { Empty, PageTitle, Panel } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/admin-format";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { WAITLIST_STATUS_LABELS, listWaitlist } from "@/lib/server/waitlist";

export default async function WaitlistAdminPage() {
  await requireStaff();
  const rows = await listWaitlist(getDb()!);
  const waiting = rows.filter((r) => r.status === "waiting").length;
  return (
    <>
      <PageTitle
        title="Waiting list"
        subtitle={`${waiting} waiting. When you mark a booking cancelled or no-show, up to 5 people waiting for that service area are texted a link to book the free slot.`}
      />
      <Panel>
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id} className={`flex flex-wrap items-start gap-3 py-3 ${r.status === "removed" || r.status === "booked" ? "opacity-60" : ""}`}>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {r.client_name} <span className="font-normal text-ink/65">· {r.service_name}</span>
                  </p>
                  <p className="text-[13px] text-ink/70">
                    {r.preferred_days} · {r.preferred_time} · joined {formatDateTime(r.created_at)}
                  </p>
                  {r.notes && <p className="text-[13px] text-ink/70">“{r.notes}”</p>}
                  <p className="mt-1 text-[12px] font-bold text-forest">
                    {WAITLIST_STATUS_LABELS[r.status]}
                    {r.notified_at && <span className="font-normal text-ink/60"> · {formatDateTime(r.notified_at)}: {r.notify_detail}</span>}
                  </p>
                </div>
                <ContactButtons phone={r.phone} />
                <div className="flex gap-2">
                  {(r.status === "waiting" || r.status === "notified"
                    ? ([
                        ["booked", "Booked"],
                        ["removed", "Remove"],
                      ] as const)
                    : ([["waiting", "Back on list"]] as const)
                  ).map(([status, label]) => (
                    <form key={status} action={setWaitlistStatusAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value={status} />
                      <SubmitButton variant="quiet" pendingText="…" className="min-h-10 px-3 text-[13px]">
                        {label}
                      </SubmitButton>
                    </form>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Nobody is on the waiting list. Clients can join from the date step of booking or at /book/waitlist.</Empty>
        )}
      </Panel>
    </>
  );
}
