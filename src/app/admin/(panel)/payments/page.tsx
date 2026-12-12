import Link from "next/link";
import { setFulfilledAction } from "@/app/admin/actions";
import { PaymentBadge, TestBadge } from "@/components/admin/badges";
import { SubmitButton } from "@/components/admin/forms";
import { Empty, PageTitle, Panel, Tabs } from "@/components/admin/ui";
import { PAYMENT_STATUSES, PAYMENT_STATUS_LABELS, formatPesewas, type PaymentStatus } from "@/lib/admin-labels";
import { formatDateTime } from "@/lib/admin-format";
import { requireStaff } from "@/lib/server/auth";
import { getDb, todayInGhana } from "@/lib/server/db";
import { listPayments, paidTotalSince } from "@/lib/server/records";
import { STUDIO_METHOD_LABELS, listStudioPayments, studioTotalSince } from "@/lib/server/studio-records";
import { StudioPaymentForm } from "@/components/admin/studio-payment-form";
import { deleteStudioPaymentAction } from "@/app/admin/actions";

type Search = { status?: string; kind?: string; view?: string };

const CHANNELS: Record<string, string> = { card: "Card", mobile_money: "Mobile Money", bank: "Bank", bank_transfer: "Bank transfer", ussd: "USSD" };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const staff = await requireStaff();
  const db = getDb()!;
  const params = await searchParams;
  const status = (PAYMENT_STATUSES as readonly string[]).includes(params.status ?? "") ? (params.status as PaymentStatus) : "all";
  const kind = params.kind === "deposit" || params.kind === "product" ? params.kind : "all";
  const payments = await listPayments(db, { status, kind, limit: 200 });

  const view = params.view === "studio" ? "studio" : "online";
  const today = todayInGhana();
  const since = [`${today}T00:00:00.000Z`, `${today.slice(0, 7)}-01T00:00:00.000Z`, `${today.slice(0, 4)}-01-01T00:00:00.000Z`];
  const totals =
    staff.role === "owner"
      ? await Promise.all(
          since.map(async (s) => {
            const [online, studio] = await Promise.all([paidTotalSince(db, s), studioTotalSince(db, s)]);
            return { total: online.total + studio.total, count: online.count + studio.count, online: online.total, studio: studio.total };
          }),
        )
      : null;
  const studioPayments = view === "studio" ? await listStudioPayments(db) : [];

  const href = (s: string, k: string) => `/admin/payments?status=${s}&kind=${k}`;

  return (
    <>
      <PageTitle title="Payments" subtitle="Online payments through Paystack, and money received at the studio." />

      {totals && (
        <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3 [&>*]:min-w-0">
          {[
            ["Today", totals[0]],
            ["This month", totals[1]],
            ["This year", totals[2]],
          ].map(([label, t]) => {
            const v = t as { total: number; count: number; online: number; studio: number };
            return (
              <div key={label as string} className="rounded-xl bg-white p-3 shadow-[0_2px_12px_rgb(14_85_54/0.07)] sm:p-4">
                <span className="block text-[12px] font-bold uppercase tracking-[0.08em] text-ink/60">{label as string}</span>
                <span className="mt-1 block truncate text-[15px] font-semibold text-forest-deep sm:text-[24px]">{formatPesewas(v.total)}</span>
                <span className="block text-[12px] text-ink/60">
                  {v.count} paid · online {formatPesewas(v.online)} · studio {formatPesewas(v.studio)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mb-4 flex gap-2">
        {(
          [
            ["online", "Online (Paystack)"],
            ["studio", "At the studio"],
          ] as const
        ).map(([v, label]) => (
          <Link
            key={v}
            href={v === "studio" ? "/admin/payments?view=studio" : "/admin/payments"}
            aria-current={view === v ? "page" : undefined}
            className={`rounded-md px-4 py-2 text-[14px] font-bold ${view === v ? "bg-forest-deep text-white" : "bg-white text-ink hover:bg-tint"}`}
          >
            {label}
          </Link>
        ))}
      </div>

      {view === "studio" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr] [&>*]:min-w-0">
          <Panel title="Record a payment">
            <p className="mb-3 text-[13px] text-ink/65">For walk-ins and product sales. For a booked client, record it on their booking instead.</p>
            <StudioPaymentForm today={today} />
          </Panel>
          <Panel title="Received at the studio">
            {studioPayments.length ? (
              <ul className="divide-y divide-line text-[14px]">
                {studioPayments.map((sp) => (
                  <li key={sp.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="font-semibold">{formatPesewas(sp.amount_pesewas)}</span>{" "}
                      <span className="text-ink/70">· {STUDIO_METHOD_LABELS[sp.method]} · {sp.client_name}</span>
                      <span className="block text-[12px] text-ink/60">
                        {formatDateTime(sp.received_at)}
                        {sp.recorded_by_name && ` · by ${sp.recorded_by_name}`}
                        {sp.note && ` · ${sp.note}`}
                        {sp.booking_id && (
                          <>
                            {" · "}
                            <Link href={`/admin/bookings/${sp.booking_id}`} className="font-bold text-forest hover:underline">
                              Booking
                            </Link>
                          </>
                        )}
                      </span>
                    </span>
                    {staff.role === "owner" && (
                      <form action={deleteStudioPaymentAction}>
                        <input type="hidden" name="id" value={sp.id} />
                        <SubmitButton variant="quiet" pendingText="…" className="min-h-9 px-3 text-[12px]">
                          Delete
                        </SubmitButton>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing recorded yet.</Empty>
            )}
          </Panel>
        </div>
      )}

      {view === "online" && (
      <>
      <Tabs
        items={[
          { href: href("all", kind), label: "All", active: status === "all" },
          ...PAYMENT_STATUSES.map((s) => ({ href: href(s, kind), label: PAYMENT_STATUS_LABELS[s], active: status === s })),
        ]}
      />
      <div className="mb-4 flex gap-2 text-[14px]">
        {(["all", "deposit", "product"] as const).map((k) => (
          <Link
            key={k}
            href={href(status, k)}
            aria-current={kind === k ? "page" : undefined}
            className={`rounded-md border px-3 py-1.5 font-semibold ${kind === k ? "border-forest text-forest" : "border-line bg-white text-ink/75"}`}
          >
            {k === "all" ? "Everything" : k === "deposit" ? "Deposits" : "Products"}
          </Link>
        ))}
      </div>

      <Panel>
        {payments.length ? (
          <ul className="divide-y divide-line">
            {payments.map((p) => (
              <li key={p.reference} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">
                      {p.kind === "product" ? `${p.quantity} × ${p.item_name}` : `Deposit: ${p.item_name}`}
                    </span>
                    <PaymentBadge status={p.status} />
                    {p.test_mode === 1 && <TestBadge />}
                  </div>
                  <p className="mt-0.5 text-[13px] text-ink/70">
                    {[p.customer_name, p.phone, p.email].filter(Boolean).join(" · ") || "No customer details"}
                  </p>
                  <p className="mt-0.5 break-all text-[12px] text-ink/55">
                    {formatDateTime(p.paid_at ?? p.created_at)}
                    {p.channel && ` · ${CHANNELS[p.channel] ?? p.channel}`} · {p.reference}
                    {p.booking_id && (
                      <>
                        {" · "}
                        <Link href={`/admin/bookings/${p.booking_id}`} className="font-bold text-forest hover:underline">
                          Booking
                        </Link>
                      </>
                    )}
                  </p>
                  {p.status === "mismatch" && (
                    <p className="mt-1 text-[13px] text-red-800">
                      Paystack reports {formatPesewas(p.paid_pesewas)} but this should be {formatPesewas(p.charge_pesewas ?? p.amount_pesewas)}. Check
                      before honouring it.
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 sm:justify-end">
                  <span className="text-[17px] font-semibold">{formatPesewas(p.paid_pesewas ?? p.amount_pesewas)}</span>
                  {p.kind === "product" && p.status === "paid" && (
                    <form action={setFulfilledAction}>
                      <input type="hidden" name="reference" value={p.reference} />
                      <input type="hidden" name="fulfilled" value={p.fulfilled ? "0" : "1"} />
                      <SubmitButton variant={p.fulfilled ? "quiet" : "primary"} pendingText="…" className="min-h-10 px-3">
                        {p.fulfilled ? "Handed over ✓" : "Mark handed over"}
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No payments here yet.</Empty>
        )}
      </Panel>
      </>
      )}
    </>
  );
}
