import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, nowIso } from "./db";
import { DUMMY_PASSWORD_HASH, hashPassword, randomToken, sha256Hex, verifyPassword } from "./crypto";

export type Role = "owner" | "frontdesk";

export interface Staff {
  id: number;
  email: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
}

export const ROLE_LABELS: Record<Role, string> = { owner: "Owner", frontdesk: "Front desk" };

const COOKIE = "lf_admin";
const SESSION_DAYS = 14;
const LOCKOUT_FAILURES = 8;
const LOCKOUT_MINUTES = 15;

interface StaffRow {
  id: number;
  email: string;
  name: string;
  role: Role;
  must_change_password: number;
  password_hash: string;
  active: number;
}

function toStaff(row: StaffRow): Staff {
  return { id: row.id, email: row.email, name: row.name, role: row.role, mustChangePassword: row.must_change_password === 1 };
}

/** The signed-in staff member, or null. Does not redirect. */
export async function currentStaff(): Promise<Staff | null> {
  const db = getDb();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!db || !token) return null;
  const row = await db
    .prepare(
      `SELECT s.* FROM sessions x JOIN staff s ON s.id = x.staff_id
       WHERE x.token_hash = ? AND x.expires_at > ? AND s.active = 1`,
    )
    .bind(await sha256Hex(token), nowIso())
    .first<StaffRow>();
  return row ? toStaff(row) : null;
}

/**
 * For admin pages and server actions: returns the staff member or sends them
 * to the sign-in page. Pass "owner" for owner-only areas.
 */
export async function requireStaff(role?: Role): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  if (role === "owner" && staff.role !== "owner") redirect("/admin?denied=1");
  return staff;
}

export type SignInResult = { ok: true; staff: Staff } | { ok: false; error: string };

export async function signIn(db: D1Database, emailInput: string, password: string): Promise<SignInResult> {
  const email = emailInput.trim().toLowerCase();
  const since = new Date(Date.now() - LOCKOUT_MINUTES * 60_000).toISOString();
  const failures = await db
    .prepare("SELECT COUNT(*) AS n FROM login_failures WHERE email = ? AND at > ?")
    .bind(email, since)
    .first<{ n: number }>();
  if ((failures?.n ?? 0) >= LOCKOUT_FAILURES) {
    return { ok: false, error: `Too many attempts. Please wait ${LOCKOUT_MINUTES} minutes and try again.` };
  }

  const row = await db.prepare("SELECT * FROM staff WHERE email = ?").bind(email).first<StaffRow>();
  const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_PASSWORD_HASH);
  if (!row || !valid || row.active !== 1) {
    await db.prepare("INSERT INTO login_failures (email, at) VALUES (?, ?)").bind(email, nowIso()).run();
    return { ok: false, error: "That email and password do not match an active account." };
  }

  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.batch([
    db.prepare("INSERT INTO sessions (token_hash, staff_id, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(
      await sha256Hex(token),
      row.id,
      nowIso(),
      expires.toISOString(),
    ),
    db.prepare("UPDATE staff SET last_login_at = ? WHERE id = ?").bind(nowIso(), row.id),
    db.prepare("DELETE FROM login_failures WHERE email = ? OR at < ?").bind(email, since),
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(nowIso()),
  ]);

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/admin",
    expires,
  });
  return { ok: true, staff: toStaff(row) };
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  const db = getDb();
  if (db && token) {
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
  }
  jar.delete({ name: COOKIE, path: "/admin" });
}

/** Changes a password and signs the person out everywhere else. */
export async function setPassword(db: D1Database, staffId: number, password: string, opts: { keepCurrentSession: boolean; mustChange: boolean }) {
  const hash = await hashPassword(password);
  const statements = [
    db.prepare("UPDATE staff SET password_hash = ?, must_change_password = ? WHERE id = ?").bind(hash, opts.mustChange ? 1 : 0, staffId),
  ];
  const token = (await cookies()).get(COOKIE)?.value;
  if (opts.keepCurrentSession && token) {
    statements.push(db.prepare("DELETE FROM sessions WHERE staff_id = ? AND token_hash != ?").bind(staffId, await sha256Hex(token)));
  } else {
    statements.push(db.prepare("DELETE FROM sessions WHERE staff_id = ?").bind(staffId));
  }
  await db.batch(statements);
}

export const MIN_PASSWORD_LENGTH = 10;
