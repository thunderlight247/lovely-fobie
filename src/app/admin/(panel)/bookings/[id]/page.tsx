import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingBadge, PaymentBadge, TestBadge } from "@/components/admin/badges";
import { ContactButtons, StatusButtons, depositLine } from "@/components/admin/booking-card";
import { Empty, PageTitle, Panel } from "@/components/admin/ui";
import { BOOKING_SOURCE_LABELS, formatPesewas } from "@/lib/admin-labels";
import { formatDateTime, formatDay, whatsappLink } from "@/lib/admin-format";
import { BUSINESS } from "@/lib/site";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getBooking, paymentsForBooking } from "@/lib/server/records";
import { BookingEditForm } from "./booking-edit-form";
import { GuideSender } from "@/components/admin/guide-sender";
import { VideoSender } from "@/components/admin/video-sender";
import { listVideoShares } from "@/lib/server/video-shares";
import { getVideos } from "@/lib/server/videos";
import { GuideLinkList } from "@/components/admin/guide-link-list";
import { listGuideGrants } from "@/lib/server/guides";
import { StudioPaymentForm } from "@/components/admin/studio-payment-form";
import { deleteStudioPaymentAction, newClientLinkAction, resendMessagesAction, sendThankYouAction, setClientChangesAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { STUDIO_METHOD_LABELS, bookingsForClient, clientKey, studioPaymentsForBooking } from "@/lib/server/studio-records";
import { requireStaff as currentStaffOrLogin } from "@/lib/server/auth";
import { todayInGhana } from "@/lib/server/db";
import { NOTIFICATION_LABELS, composeMessage, notificationsForBooking } from "@/lib/server/notify";
import { getCatalog } from "@/lib/server/catalog";
import { CONSULTATION_SECTIONS } from "@/lib/consultation-form";
import { PostponeForm } from "@/components/admin/postpone-form";
import { BOOKING_TIMES } from "@/lib/site";
import { STARS_FOR_REWARD, referralSummary } from "@/lib/server/referrals";
import { clientReviewFor, editState, getManagedBooking, listChanges, manageUrl } from "@/lib/server/booking-manage";
import { findPromo } from "@/lib/promo";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 py-2 text-[15px]">
      <dt className="text-[13px] font-bold text-ink/65">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  await requireStaff();
  const db = getDb()!;
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [booking, payments, guideLinks, studioPayments, notifications, form, managed, changes, clientReview, allVideos, videoShares] = await Promise.all([
    getBooking(db, id),
    paymentsForBooking(db, id),
    listGuideGrants(db, id),
    studioPaymentsForBooking(db, id),
    notificationsForBooking(db, id),
    db.prepare("SELECT answers, updated_at FROM consultation_forms WHERE booking_id = ? ORDER BY updated_at DESC LIMIT 1").bind(id).first<{ answers: string; updated_at: string }>(),
    // Client link, change history and review: null/empty until migration 0011 has run.
    getManagedBooking(db, id),
    listChanges(db, id),
    clientReviewFor(db, id),
    // Private consultation videos and links sent: empty until migration 0013 has run.
    getVideos(),
    listVideoShares(db, id),
  ]);
  const consultationVideos = allVideos.filter((v) => v.isPrivate).reverse();
  let formAnswers: Record<string, string | string[]> | null = null;
  try {
    formAnswers = form ? (JSON.parse(form.answers) as Record<string, string | string[]>) : null;
  } catch {
    formAnswers = null;
  }
  if (!booking) notFound();
  const staff = await currentStaffOrLogin();
  const key = booking.phone ? clientKey(booking.phone) : "";
  const history = key.length === 9 ? (await bookingsForClient(db, key)).filter((b) => b.id !== booking.id) : [];
  const pastVisits = history.filter((b) => b.status === "completed").length;
  const stars = key.length === 9 ? await referralSummary(db, key) : null;
  const noShows = history.filter((b) => b.status === "no_show").length;
  const paidOnline = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + (p.paid_pesewas ?? 0), 0);
  const paidStudio = studioPayments.reduce((sum, p) => sum + p.amount_pesewas, 0);
  const { created } = await searchParams;
  const updater = booking.updated_by
    ? await db.prepare("SELECT name FROM staff WHERE id = ?").bind(booking.updated_by).first<{ name: string }>()
    : null;

  const firstName = booking.client_name.split(" ")[0];
  const when = [booking.preferred_date && formatDay(booking.preferred_date), booking.preferred_time].filter(Boolean).join(" at ");
  const confirmText = `Hello ${firstName}, this is ${BUSINESS.name}. Your ${booking.service_name} appointment${
    when ? ` on ${when}` : ""
  } is confirmed. We are at Dave Junction, Ho. See you soon!`;
  const deposit = depositLine(booking);
  const clientLink = managed?.manage_token ? manageUrl(managed.manage_token) : null;
  const clientEdit = managed ? editState(managed) : null;
  const promo = findPromo(managed?.promo);
  const linkText = clientLink
    ? `Hello ${firstName}, here is your Lovely Fobie booking page. You can change or add services there before your visit, and review it afterwards: ${clientLink}`
    : "";

  return (
    <>
      <Link href="/admin/bookings" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All bookings
      </Link>
      {created && <p className="mb-4 rounded-md bg-tint px-3 py-2 text-[14px] text-forest-deep">Booking added.</p>}
      <PageTitle title={booking.client_name} subtitle={booking.service_name} action={<BookingBadge status={booking.status} />} />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
        <div className="space-y-5">
          <Panel title="Next step">
            <StatusButtons id={booking.id} status={booking.status} />
            {booking.status === "completed" && <p className="text-[14px] text-ink/75">This visit is complete.</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <ContactButtons phone={booking.phone} />
              <a
                href={whatsappLink(booking.phone, confirmText)}
                target="_blank"
                rel="noreferrer"
                className="text-[14px] font-bold text-forest hover:underline"
              >
                Send confirmation on WhatsApp →
              </a>
            </div>
          </Panel>

          <Panel title="Client's booking page">
            {!managed ? (
              <p className="text-[14px] text-ink/75">Client links start working once the database update (migration 0011) has run.</p>
            ) : (
              <>
                <p className="mb-3 text-[14px] text-ink/75">
                  {clientEdit?.open
                    ? `The client can change or add services until the end of ${formatDay(clientEdit.closesOn)}.`
                    : `Client changes are closed: ${clientEdit?.reason ?? ""}`}{" "}
                  {booking.status === "completed" ? "They can review the visit from this link." : "After you mark the visit completed, they can review it from this link."}
                </p>
                {clientLink ? (
                  <>
                    <input readOnly value={clientLink} aria-label="Client link" className="w-full rounded-md border border-line bg-mist px-3 py-2 font-mono text-[12px]" />
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      {booking.phone && (
                        <a href={whatsappLink(booking.phone, linkText)} target="_blank" rel="noreferrer" className="text-[14px] font-bold text-forest hover:underline">
                          Send link on WhatsApp →
                        </a>
                      )}
                      <form action={newClientLinkAction}>
                        <input type="hidden" name="id" value={booking.id} />
                        <SubmitButton variant="quiet" pendingText="…" className="min-h-9 px-3 text-[12px]">
                          New link
                        </SubmitButton>
                      </form>
                      {(booking.status === "new" || booking.status === "confirmed") && (
                        <form action={setClientChangesAction}>
                          <input type="hidden" name="id" value={booking.id} />
                          <input type="hidden" name="close" value={managed.edit_closed_at ? "0" : "1"} />
                          <SubmitButton variant="quiet" pendingText="…" className="min-h-9 px-3 text-[12px]">
                            {managed.edit_closed_at ? "Reopen changes" : "Close changes now"}
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  </>
                ) : (
                  <form action={newClientLinkAction}>
                    <input type="hidden" name="id" value={booking.id} />
                    <SubmitButton pendingText="…">Make client link</SubmitButton>
                  </form>
                )}
                {clientReview && (
                  <p className="mt-3 border-t border-line pt-3 text-[14px]">
                    <span className="text-gold">{"★".repeat(clientReview.rating)}</span> “{clientReview.body}”{" "}
                    <span className="text-ink/60">· {clientReview.visible ? "shown on the website" : "waiting for approval"}</span>{" "}
                    <Link href="/admin/reviews" className="font-bold text-forest hover:underline">
                      Reviews →
                    </Link>
                  </p>
                )}
              </>
            )}
          </Panel>

          {(booking.status === "confirmed" || booking.status === "new") && (
            <Panel title="Postpone">
              {booking.postponed_from && <p className="mb-3 text-[13px] text-ink/70">Already postponed once (was {booking.postponed_from}).</p>}
              <PostponeForm id={booking.id} today={todayInGhana()} times={BOOKING_TIMES} />
            </Panel>
          )}

          <Panel title="Change appointment">
            <BookingEditForm
              id={booking.id}
              preferredDate={booking.preferred_date ?? ""}
              preferredTime={booking.preferred_time ?? ""}
              staffNotes={booking.staff_notes ?? ""}
            />
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Details">
            <dl className="divide-y divide-line">
              <Row label="Phone">{booking.phone || "—"}</Row>
              {booking.email && <Row label="Email">{booking.email}</Row>}
              <Row label="Date">{formatDay(booking.preferred_date)}</Row>
              <Row label="Time">{booking.preferred_time || "—"}</Row>
              {(booking.hair_type || booking.hair_length) && <Row label="Hair">{[booking.hair_type, booking.hair_length].filter(Boolean).join(", ")}</Row>}
              {booking.client_notes && <Row label="Client notes">{booking.client_notes}</Row>}
              <Row label="Came from">{BOOKING_SOURCE_LABELS[booking.source] ?? booking.source}</Row>
              <Row label="Received">{formatDateTime(booking.created_at)}</Row>
              {updater && (
                <Row label="Last change">
                  {formatDateTime(booking.updated_at)} by {updater.name}
                </Row>
              )}
              {deposit && <Row label="Deposit">{deposit}</Row>}
              {managed && (managed.discount_percent ?? 0) > 0 && (
                <Row label="Promo">
                  {promo?.name ?? managed.promo ?? "Promotion"}: {managed.discount_percent}% off services (booked on the promo day; it applies to services added later too)
                </Row>
              )}
            </dl>
          </Panel>

          <Panel title="Changes to this booking">
            {changes === null ? (
              <p className="text-[14px] text-ink/75">The change history starts once the database update (migration 0011) has run.</p>
            ) : changes.length ? (
              <ul className="divide-y divide-line text-[14px]">
                {changes.map((c) => (
                  <li key={c.id} className="py-2">
                    <p>
                      <span className="font-semibold">{c.summary}</span>
                      <span className="block text-[12px] text-ink/60">
                        {formatDateTime(c.created_at)} ·{" "}
                        {c.actor === "client" ? "by the client (booking link)" : c.actor === "system" ? "automatic" : `by ${c.staff_name ?? "staff"}`}
                      </span>
                    </p>
                    {(c.before_value || c.after_value) && (
                      <p className="mt-1 text-[13px] text-ink/80">
                        {c.before_value && <s className="text-ink/50">{c.before_value}</s>}
                        {c.before_value && c.after_value && " → "}
                        {c.after_value}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No changes since the booking was made.</Empty>
            )}
          </Panel>

          {booking.status === "completed" && !notifications.some((n) => n.kind === "thank_you" && n.status === "sent") && (
            <Panel title="Thank-you message">
              <p className="mb-2 text-[14px] text-ink/75">Nothing is sent until you approve it. The client will get this by SMS{booking.email ? " and email" : ""}:</p>
              <p className="whitespace-pre-line rounded-md bg-mist p-3 text-[14px]">
                {composeMessage("thank_you", booking, (await getCatalog()).settings.contact).text}
              </p>
              <ActionForm action={sendThankYouAction} className="mt-3">
                <input type="hidden" name="id" value={booking.id} />
                <SubmitButton pendingText="Sending…">Approve &amp; Send Thank-You</SubmitButton>
              </ActionForm>
            </Panel>
          )}

          <Panel title="Messages sent to the client">
            {notifications.length ? (
              <ul className="divide-y divide-line text-[14px]">
                {notifications.map((n) => (
                  <li key={`${n.kind}-${n.channel}`} className="flex items-baseline justify-between gap-3 py-2">
                    <span>
                      {NOTIFICATION_LABELS[n.kind]} · {n.channel === "sms" ? "SMS" : "Email"}
                      {n.detail && <span className="block text-[12px] text-ink/60">{n.detail}</span>}
                    </span>
                    <span
                      className={`shrink-0 text-[12px] font-bold ${n.status === "sent" ? "text-forest" : n.status === "failed" ? "text-red-700" : "text-ink/55"}`}
                    >
                      {n.status === "sent" ? `Sent ${formatDateTime(n.created_at)}` : n.status === "failed" ? "Failed" : "Not sent"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing sent yet. Confirmation when the client pays, a reminder an hour before, and a thank-you after the visit, once you approve it.</Empty>
            )}
            {notifications.some((n) => n.status === "failed" || n.detail?.endsWith("is not set up yet")) && (
              <ActionForm action={resendMessagesAction} className="mt-3 border-t border-line pt-3">
                <input type="hidden" name="id" value={booking.id} />
                <SubmitButton pendingText="Sending…">Send Again</SubmitButton>
              </ActionForm>
            )}
          </Panel>

          {formAnswers && (
            <Panel title={`Consultation form · ${formatDateTime(form!.updated_at)}`}>
              <div className="space-y-4 text-[14px]">
                {CONSULTATION_SECTIONS.map((section) => (
                  <div key={section.title}>
                    <h3 className="mb-1 font-sans text-[13px] font-bold uppercase tracking-[0.06em] text-ink/60">{section.title}</h3>
                    <dl className="divide-y divide-line">
                      {section.fields
                        .filter((f) => formAnswers![f.id] !== undefined)
                        .map((f) => (
                          <div key={f.id} className="grid gap-1 py-1.5 sm:grid-cols-[45%_1fr] sm:gap-3">
                            <dt className="text-ink/65">{f.label}</dt>
                            <dd className="font-semibold">{([] as string[]).concat(formAnswers![f.id]).join(", ")}</dd>
                          </div>
                        ))}
                    </dl>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <Panel title="Hair care guides">
            <p className="mb-3 text-[14px] text-ink/75">
              {booking.service_slug === "online-hair-consultation"
                ? "After the consultation, send the client a private link to all three guides."
                : "Send this client a private link to the three hair care guides."}
            </p>
            <GuideSender bookingId={booking.id} compact />
            {guideLinks.length > 0 && <GuideLinkList links={guideLinks} className="mt-4" />}
          </Panel>

          {(consultationVideos.length > 0 || booking.service_slug === "online-hair-consultation") && (
            <Panel title="Consultation videos">
              {consultationVideos.length === 0 ? (
                <p className="text-[14px] text-ink/75">
                  No private consultation videos yet. The owner can upload them on the{" "}
                  <Link href="/admin/videos" className="font-bold text-forest hover:underline">
                    Videos page
                  </Link>
                  .
                </p>
              ) : (
                <>
                  <p className="mb-3 text-[14px] text-ink/75">
                    Tick the videos for this client, then send them the private link. It works for 30 days.
                  </p>
                  <VideoSender
                    bookingId={booking.id}
                    videos={consultationVideos.map((v) => ({ id: v.id, title: v.title }))}
                    shares={videoShares.map((sh) => ({
                      id: sh.id,
                      created_at: sh.created_at,
                      expires_at: sh.expires_at,
                      revoked_at: sh.revoked_at,
                      open_count: sh.open_count,
                      last_opened_at: sh.last_opened_at,
                      count: sh.videoIds.length,
                    }))}
                  />
                </>
              )}
            </Panel>
          )}

          <Panel title="Client history">
            {history.length === 0 ? (
              <p className="text-[14px] text-ink/75">First booking from this phone number.</p>
            ) : (
              <p className="text-[14px] text-ink/80">
                {pastVisits} past visit{pastVisits === 1 ? "" : "s"} · {history.length} other booking{history.length === 1 ? "" : "s"}
                {noShows > 0 && <span className="font-bold text-red-700"> · {noShows} no-show{noShows === 1 ? "" : "s"}</span>}
              </p>
            )}
            {booking.postponed_from && <p className="mt-2 text-[14px] text-ink/80">Postponed from {booking.postponed_from}.</p>}
            {booking.referrer_phone && (
              <p className="mt-2 text-[14px] text-ink/80">
                Referred by{" "}
                <Link href={`/admin/clients/${clientKey(booking.referrer_phone)}`} className="font-bold text-forest hover:underline">
                  {booking.referrer_name || "a friend"} ({booking.referrer_phone})
                </Link>
                . They earn a star when this visit is completed.
              </p>
            )}
            {stars && stars.stars > 0 && (
              <p className="mt-2 text-[14px] font-semibold text-gold-ink">
                ★ {stars.available} referral star{stars.available === 1 ? "" : "s"}
                {stars.rewardsDue > 0 ? ` · free treatment earned!` : ` · ${STARS_FOR_REWARD - (stars.available % STARS_FOR_REWARD)} more for a free treatment`}
              </p>
            )}
            {key.length === 9 && (
              <Link href={`/admin/clients/${key}`} className="mt-2 inline-block text-[14px] font-bold text-forest hover:underline">
                Open client record →
              </Link>
            )}
          </Panel>

          <Panel title="Payment received at the studio">
            <StudioPaymentForm bookingId={booking.id} today={todayInGhana()} />
          </Panel>

          <Panel title={`Payments · ${formatPesewas(paidOnline + paidStudio)} received`}>
            {studioPayments.length > 0 && (
              <ul className="mb-2 divide-y divide-line text-[14px]">
                {studioPayments.map((sp) => (
                  <li key={sp.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="font-semibold">{formatPesewas(sp.amount_pesewas)}</span>{" "}
                      <span className="text-ink/70">· {STUDIO_METHOD_LABELS[sp.method]} at the studio</span>
                      <span className="block text-[12px] text-ink/60">
                        {formatDateTime(sp.received_at)}
                        {sp.recorded_by_name && ` · recorded by ${sp.recorded_by_name}`}
                        {sp.note && ` · ${sp.note}`}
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
            )}
            {payments.length ? (
              <ul className="divide-y divide-line text-[14px]">
                {payments.map((p) => (
                  <li key={p.reference} className="py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{formatPesewas(p.paid_pesewas ?? p.amount_pesewas)}</span>
                      <PaymentBadge status={p.status} />
                      {p.test_mode === 1 && <TestBadge />}
                    </div>
                    <p className="mt-0.5 break-all text-[12px] text-ink/60">
                      {p.reference} · {formatDateTime(p.paid_at ?? p.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : studioPayments.length === 0 ? (
              <Empty>No payments recorded for this booking yet.</Empty>
            ) : null}
          </Panel>
        </div>
      </div>
    </>
  );
}
