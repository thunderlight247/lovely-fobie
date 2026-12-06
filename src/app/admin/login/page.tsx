import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { currentStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (!getDb()) {
    return (
      <AuthCard
        title="Not connected yet"
        intro="The studio dashboard runs on Cloudflare. It will be available here once the site has moved there. The public website keeps working as normal."
      >
        <a href="/" className="text-[14px] font-bold text-forest underline-offset-4 hover:underline">
          ← Back to the website
        </a>
      </AuthCard>
    );
  }
  const staff = await currentStaff();
  if (staff) redirect(staff.mustChangePassword ? "/admin/welcome" : "/admin");
  return (
    <AuthCard title="Sign in" intro="For Lovely Fobie staff. Ask the owner if you need an account.">
      <LoginForm />
    </AuthCard>
  );
}
