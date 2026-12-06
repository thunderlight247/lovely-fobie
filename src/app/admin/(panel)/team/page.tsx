import { PageTitle, Panel } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/admin-format";
import { ROLE_LABELS, requireStaff, type Role } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { AddStaffForm, StaffControls } from "./team-forms";

interface Row {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: number;
  must_change_password: number;
  last_login_at: string | null;
}

export default async function TeamPage() {
  const me = await requireStaff("owner");
  const db = getDb()!;
  const { results } = await db
    .prepare("SELECT id, name, email, role, active, must_change_password, last_login_at FROM staff ORDER BY active DESC, role DESC, name")
    .all<Row>();

  return (
    <>
      <PageTitle title="Team" subtitle="Who can sign in to the Studio Desk." />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <Panel title="People">
          <ul className="divide-y divide-line">
            {results.map((s) => (
              <li key={s.id} className={`py-4 ${s.active ? "" : "opacity-70"}`}>
                <p className="font-bold">
                  {s.name} {s.id === me.id && <span className="font-normal text-ink/60">(you)</span>}
                </p>
                <p className="text-[14px] text-ink/75">
                  {s.email} · {ROLE_LABELS[s.role]}
                  {!s.active && " · access off"}
                </p>
                <p className="mb-2 text-[12px] text-ink/55">
                  {s.must_change_password ? "Has not chosen a password yet" : `Last signed in ${formatDateTime(s.last_login_at)}`}
                </p>
                <StaffControls id={s.id} role={s.role} active={s.active === 1} isMe={s.id === me.id} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Add someone">
          <p className="mb-4 text-[14px] text-ink/75">
            You will get a temporary password to pass on in person or by WhatsApp. They choose their own at first sign-in.
          </p>
          <AddStaffForm />
        </Panel>
      </div>
    </>
  );
}
