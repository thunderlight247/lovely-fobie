import Link from "next/link";
import { Empty, PageTitle, Panel } from "@/components/admin/ui";
import { inputClass } from "@/components/admin/styles";
import { formatPesewas } from "@/lib/admin-labels";
import { formatDay } from "@/lib/admin-format";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { listClients } from "@/lib/server/studio-records";
import { cleanText } from "@/lib/server/records";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const staff = await requireStaff();
  const db = getDb()!;
  const q = cleanText((await searchParams).q, 60);
  const clients = await listClients(db, q);
  const owner = staff.role === "owner";

  return (
    <>
      <PageTitle title="Clients" subtitle="Built from bookings, grouped by phone number. Open a client to see their full history." />
      <form className="mb-5 flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          Search clients
        </label>
        <input id="q" name="q" defaultValue={q} placeholder="Search by name or phone" className={`${inputClass} max-w-md`} />
        <button className="min-h-11 rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest hover:text-forest">Search</button>
      </form>
      <Panel>
        {clients.length ? (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-line text-[12px] uppercase tracking-[0.06em] text-ink/60">
                  <th className="px-4 py-2 sm:px-2">Client</th>
                  <th className="px-2 py-2">Visits</th>
                  <th className="px-2 py-2">No-shows</th>
                  <th className="px-2 py-2">Last visit</th>
                  <th className="px-2 py-2">Next</th>
                  {owner && <th className="px-2 py-2 text-right">Paid</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {clients.map((c) => (
                  <tr key={c.key} className="hover:bg-mist">
                    <td className="px-4 py-2.5 sm:px-2">
                      <Link href={`/admin/clients/${c.key}`} className="font-bold text-ink hover:text-forest hover:underline">
                        {c.name}
                      </Link>
                      <span className="block text-[12px] text-ink/60">{c.phone}</span>
                    </td>
                    <td className="px-2 py-2.5">
                      {c.completed} <span className="text-ink/50">/ {c.bookings}</span>
                    </td>
                    <td className={`px-2 py-2.5 ${c.noShows ? "font-bold text-red-700" : "text-ink/50"}`}>{c.noShows}</td>
                    <td className="px-2 py-2.5">{c.lastVisit ? formatDay(c.lastVisit).replace(/ \d{4}$/, "") : "—"}</td>
                    <td className="px-2 py-2.5">{c.nextVisit ? formatDay(c.nextVisit).replace(/ \d{4}$/, "") : "—"}</td>
                    {owner && <td className="px-2 py-2.5 text-right font-semibold">{formatPesewas(c.paid)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>{q ? `No clients match “${q}”.` : "Clients appear here once bookings come in."}</Empty>
        )}
      </Panel>
    </>
  );
}
