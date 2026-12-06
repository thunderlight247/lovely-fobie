import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { PasswordForm } from "@/components/admin/password-form";
import { requireStaff } from "@/lib/server/auth";

export default async function WelcomePage() {
  const staff = await requireStaff();
  if (!staff.mustChangePassword) redirect("/admin");
  return (
    <AuthCard
      title={`Welcome, ${staff.name.split(" ")[0]}`}
      intro="Before you start, replace the temporary password you were given with one only you know."
    >
      <PasswordForm first />
    </AuthCard>
  );
}
