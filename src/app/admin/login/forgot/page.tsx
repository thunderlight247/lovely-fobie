import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { ForgotForm } from "./forgot-form";

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot password"
      intro="Enter the email you use for Studio Desk. We will email you a link to choose a new password."
    >
      <ForgotForm />
      <p className="mt-6 text-center text-[13px]">
        <Link href="/admin/login" className="font-semibold text-forest hover:underline">
          ← Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
