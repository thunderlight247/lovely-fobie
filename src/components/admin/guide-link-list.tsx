import Link from "next/link";
import { revokeGuideAction } from "@/app/admin/actions";
import { formatDateTime } from "@/lib/admin-format";
import type { GuideGrant } from "@/lib/server/guides";
import { SubmitButton } from "./forms";

export function GuideLinkList({ links, className = "", showClient = false }: { links: GuideGrant[]; className?: string; showClient?: boolean }) {
  return (
    <ul className={`divide-y divide-line text-[14px] ${className}`}>
      {links.map((g) => (
        <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
          <span className="min-w-0">
            {showClient && (
              <span className="block font-semibold">
                {g.booking_id ? (
                  <Link href={`/admin/bookings/${g.booking_id}`} className="hover:text-forest hover:underline">
                    {g.client_name}
                  </Link>
                ) : (
                  g.client_name
                )}
                {g.phone && <span className="font-normal text-ink/65"> · {g.phone}</span>}
              </span>
            )}
            <span className="block text-[12px] text-ink/65">
              Sent {formatDateTime(g.created_at)} ·{" "}
              {g.revoked_at
                ? `turned off ${formatDateTime(g.revoked_at)}`
                : g.open_count
                  ? `opened ${g.open_count}× (last ${formatDateTime(g.last_opened_at)})`
                  : "not opened yet"}
            </span>
          </span>
          {!g.revoked_at && (
            <form action={revokeGuideAction}>
              <input type="hidden" name="id" value={g.id} />
              <SubmitButton variant="quiet" pendingText="…" className="min-h-9 px-3 text-[13px]">
                Turn off link
              </SubmitButton>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
