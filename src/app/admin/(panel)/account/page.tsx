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
        <Panel title="This device">
          <div className="flex flex-wrap gap-3">
            <form action={signOutAction}>
              <button className="min-h-11 rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest hover:text-forest">
                Sign Out
              </button>
            </form>
            <Link
              href="/admin/guides"
              className="inline-flex min-h-11 items-center rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest hover:text-forest"
            >
              Hair Care Guides
            </Link>
            {staff.role === "owner" && (
              <Link
                href="/admin/team"
                className="inline-flex min-h-11 items-center rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest hover:text-forest"
              >
                Manage Team
              </Link>
            )}
            <Link href="/" className="inline-flex min-h-11 items-center rounded-md px-2 text-[14px] font-bold text-forest hover:underline">
              View the website
            </Link>
          </div>
        </Panel>
      </div>
    </>
  );
}
