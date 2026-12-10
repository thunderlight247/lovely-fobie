import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { redirect } from "next/navigation";
import { currentStaff, pendingSignIn } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { VerifyForm } from "./verify-form";

export default async function VerifyPage() {
  const db = getDb();
  const pending = db ? await pendingSignIn(db) : null;
  if (!pending) {
    // Just signed in with the code: go to the dashboard.
    const staff = db ? await currentStaff() : null;
    if (staff) redirect(staff.mustChangePassword ? "/admin/welcome" : "/admin");
    return (
      <AuthCard title="Sign-in expired" intro="This sign-in has expired or had too many wrong codes. Please sign in again.">
        <Link href="/admin/login" className="btn-primary w-full py-3">
          Sign In Again
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="Check your email"
      intro={
        <>
          We sent a 6-digit code to <b>{pending.email}</b>. Enter it below to finish signing in. It expires in 10 minutes.
        </>
      }
    >
      <VerifyForm />
      <p className="mt-6 text-center text-[13px]">
        <Link href="/admin/login" className="font-semibold text-forest hover:underline">
          Use a different account
        </Link>
      </p>
    </AuthCard>
  );
}
