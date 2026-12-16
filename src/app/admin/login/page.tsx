import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { currentStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string; reset?: string }> }) {
  const { expired, reset } = await searchParams;
  if (!getDb()) {
    return (
      <AuthCard
        title="Studio Desk unavailable"
        intro="The Studio Desk cannot reach its database right now. The public website keeps working as normal; please try again shortly."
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
    <AuthCard
      title="Sign in"
      intro={
        reset
          ? "Your password is changed. Sign in with your new password."
          : expired
            ? "That sign-in expired or had too many wrong codes. Please sign in again."
            : "For Lovely Fobie staff. Ask the owner if you need an account."
      }
    >
      <LoginForm />
    </AuthCard>
  );
}
