import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { resetLinkStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ResetForm } from "./reset-form";

// The link's token is in the address: never pass it on to other sites.
export const metadata: Metadata = { referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; expired?: string }> }) {
  const { token = "" } = await searchParams;
  const db = getDb();
  const staff = db && token ? await resetLinkStaff(db, token.slice(0, 100)) : null;
  if (!staff) {
    return (
      <AuthCard title="Link expired" intro="This reset link has expired or was already used. You can ask for a new one.">
        <Link href="/admin/login/forgot" className="btn-primary w-full py-3">
          Get A New Link
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password" intro={`For ${staff.name}. This signs you out on every other phone and computer.`}>
      <ResetForm token={token.slice(0, 100)} />
    </AuthCard>
  );
}
