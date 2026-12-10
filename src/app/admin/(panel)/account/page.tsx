import Link from "next/link";
import { signOutAction } from "@/app/admin/actions";
import { PasswordForm } from "@/components/admin/password-form";
import { PageTitle, Panel } from "@/components/admin/ui";
import { ROLE_LABELS, requireStaff } from "@/lib/server/auth";

export default async function AccountPage() {
  const staff = await requireStaff();
  return (
    <>
      <PageTitle title="Account" subtitle={`${staff.name} · ${ROLE_LABELS[staff.role]} · ${staff.email}`} />
      <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel title="Change password">
          <PasswordForm />
        </Panel>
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
