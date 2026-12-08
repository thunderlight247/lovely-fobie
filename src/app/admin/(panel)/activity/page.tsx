import Link from "next/link";
import { Empty, PageTitle, Panel, Tabs } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/admin-format";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ACTIVITY_AREA_LABELS, listActivity, type ActivityArea } from "@/lib/server/studio-records";

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  await requireStaff("owner");
  const db = getDb()!;
  const requested = (await searchParams).area;
  const area = requested && requested in ACTIVITY_AREA_LABELS ? (requested as ActivityArea) : undefined;
  const rows = await listActivity(db, { area, limit: 300 });

  return (
    <>
      <PageTitle title="Activity" subtitle="Everything staff change in the Studio Desk: who, what and when." />
      <Tabs
        items={[
          { href: "/admin/activity", label: "Everything", active: !area },
          ...(Object.keys(ACTIVITY_AREA_LABELS) as ActivityArea[]).map((a) => ({
            href: `/admin/activity?area=${a}`,
            label: ACTIVITY_AREA_LABELS[a],
            active: area === a,
          })),
        ]}
      />
      <Panel>
        {rows.length ? (
          <ul className="divide-y divide-line text-[14px]">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5">
                <span className="w-36 shrink-0 text-[12px] text-ink/60">{formatDateTime(r.created_at)}</span>
                <span className="min-w-0 flex-1">
                  {r.target_href ? (
                    <Link href={r.target_href} className="hover:text-forest hover:underline">
                      {r.summary}
                    </Link>
                  ) : (
                    r.summary
                  )}
                </span>
                <span className="text-[12px] font-semibold text-ink/65">
                  {r.staff_name ?? "System"} · {ACTIVITY_AREA_LABELS[r.area] ?? r.area}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No activity recorded yet.</Empty>
        )}
      </Panel>
    </>
  );
}
