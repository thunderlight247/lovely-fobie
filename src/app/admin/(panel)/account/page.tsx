import Link from "next/link";
import { sendTestSmsAction, signOutAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";
import { messagingStatus, recentSmsFailures, smsBalance } from "@/lib/server/notify";
import { getDb } from "@/lib/server/db";
import { PasswordForm } from "@/components/admin/password-form";
import { PageTitle, Panel } from "@/components/admin/ui";
import { ROLE_LABELS, requireStaff } from "@/lib/server/auth";

/** Warn the owner at or below this many SMS. */
const LOW_SMS = 30;

export default async function AccountPage() {
  const staff = await requireStaff();
  const db = getDb();
  const beat = staff.role === "owner" && db
    ? await db.prepare("SELECT value FROM site_settings WHERE key = 'cron_heartbeat'").first<{ value: string }>().catch(() => null)
    : null;
  const lastRun = beat ? (JSON.parse(beat.value) as { at: string }).at : null;
  const reminderJobOk = !!lastRun && Date.now() - new Date(lastRun).getTime() < 40 * 60_000;
  const [balance, failures] =
    staff.role === "owner" ? await Promise.all([smsBalance(), db ? recentSmsFailures(db).catch(() => []) : []]) : [null, []];
  return (
    <>
      <PageTitle title="Account" subtitle={`${staff.name} · ${ROLE_LABELS[staff.role]} · ${staff.email}`} />
      <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel title="Change password">
          <PasswordForm />
        </Panel>
        {staff.role === "owner" && (
          <Panel title="Test SMS messages">
            <p className="mb-3 text-[14px] text-ink/70">
              SMS is {messagingStatus().sms ? "set up" : "not set up"}. Send one test text to check that clients will get their booking
              messages.
            </p>
            {balance && (
              <p className={`mb-3 rounded-md px-3 py-2 text-[14px] ${balance.ok && (balance.units ?? 1) > LOW_SMS ? "bg-tint text-forest-deep" : "bg-red-50 text-red-800"}`}>
                {!balance.ok
                  ? `Arkesel: ${balance.detail}`
                  : balance.units === undefined
                    ? "Arkesel is connected."
                    : `Arkesel is connected. ${balance.units.toLocaleString("en-GH")} SMS left.${balance.units <= LOW_SMS ? " Please top up soon so clients keep getting their messages." : ""}`}
              </p>
            )}
            <p className={`mb-3 text-[13px] ${reminderJobOk ? "text-ink/70" : "font-bold text-red-700"}`}>
              {lastRun
                ? `Reminder check last ran ${new Date(lastRun).toLocaleString("en-GB", { timeZone: "Africa/Accra", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}${reminderJobOk ? " (runs every 15 minutes)." : ". It should run every 15 minutes: please tell your developer."}`
                : "The reminder check has not reported yet (it runs every 15 minutes)."}
            </p>
            {failures.length > 0 && (
              <div className="mb-3 text-[14px]">
                <p className="font-bold">Texts that failed this week (open to send again):</p>
                <ul className="mt-1 space-y-1">
                  {failures.map((f) => (
                    <li key={f.id}>
                      <Link href={`/admin/bookings/${f.id}`} className="font-bold text-forest hover:underline">
                        {f.client_name}
                      </Link>
                      {f.detail && <span className="text-ink/65"> · {f.detail}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ActionForm action={sendTestSmsAction} className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <label htmlFor="test-phone" className={labelClass}>
                  Phone number
                </label>
                <input id="test-phone" name="phone" type="tel" required placeholder="024 123 4567" className={inputClass} />
              </div>
              <SubmitButton pendingText="Sending…">Send test SMS</SubmitButton>
            </ActionForm>
          </Panel>
        )}
        <Panel title="More">
          <ul className="divide-y divide-line">
            {[
              ["/admin/clients", "Clients", "Everyone who has booked, with their history and referral stars"],
              ["/admin/waitlist", "Waiting list", "Clients waiting for a free slot"],
              ["/admin/guides", "Hair care guides", "Send the 3 guides after a consultation"],
              ...(staff.role === "owner"
                ? [
                    ["/admin/content", "Site content", "Hours, policies, contact details, announcement"],
                    ["/admin/activity", "Activity", "Who changed what, and when"],
                    ["/admin/team", "Team", "Who can sign in"],
                  ]
                : []),
              ["/", "View the website", "Opens the public site"],
            ].map(([href, label, hint]) => (
              <li key={href}>
                <Link href={href} className="flex items-center justify-between gap-3 py-3 hover:text-forest">
                  <span>
                    <span className="block font-bold">{label}</span>
                    <span className="block text-[13px] text-ink/65">{hint}</span>
                  </span>
                  <span aria-hidden className="text-forest">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <form action={signOutAction} className="mt-4 border-t border-line pt-4">
            <button className="min-h-11 rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest hover:text-forest">
              Sign Out
            </button>
          </form>
        </Panel>
      </div>
    </>
  );
}
