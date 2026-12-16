import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, nowIso } from "./db";
import { DUMMY_PASSWORD_HASH, hashPassword, hexEqual, randomToken, sha256Hex, verifyPassword } from "./crypto";
import { messagingStatus, sendEmail, siteUrl } from "./notify";
import { overLimit, visitorKey } from "./rate-limit";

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
const SESSION_DAYS = 7;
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

export type SignInResult =
  | { ok: true; staff: Staff; needsCode: false }
  | { ok: true; staff: Staff; needsCode: true; sentTo: string }
  | { ok: false; error: string };

const CHALLENGE_COOKIE = "lf_2fa";
const CODE_MINUTES = 10;
const CODE_ATTEMPTS = 5;

/** Masks an email for display: "lovelyfobie247@gmail.com" → "lo••••••@gmail.com". */
function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  return `${user.slice(0, 2)}${"•".repeat(Math.max(2, user.length - 2))}@${domain}`;
}

async function createSession(db: D1Database, staffId: number): Promise<void> {
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.batch([
    db.prepare("INSERT INTO sessions (token_hash, staff_id, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(
      await sha256Hex(token),
      staffId,
      nowIso(),
      expires.toISOString(),
    ),
    db.prepare("UPDATE staff SET last_login_at = ? WHERE id = ?").bind(nowIso(), staffId),
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(nowIso()),
    db.prepare("DELETE FROM login_challenges WHERE expires_at < ?").bind(nowIso()),
  ]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/admin", expires });
}

function sixDigitCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, "0");
}

/** Emails a fresh code for a pending sign-in. */
async function sendLoginCode(db: D1Database, staff: StaffRow, token: string): Promise<boolean> {
  const code = sixDigitCode();
  await db
    .prepare("UPDATE login_challenges SET code_hash = ?, attempts = 0, expires_at = ? WHERE token_hash = ?")
    .bind(await sha256Hex(`${code}:${token}`), new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(), await sha256Hex(token))
    .run();
  const result = await sendEmail(
    staff.email,
    `Your Studio Desk sign-in code: ${code}`,
    `Hello ${staff.name.split(" ")[0]},\n\nYour Lovely Fobie Studio Desk sign-in code is ${code}. It expires in ${CODE_MINUTES} minutes.\n\nIf you did not try to sign in, someone may know your password: sign in and change it, or ask the owner to reset it.`,
  );
  return result.status === "sent";
}

export async function signIn(db: D1Database, emailInput: string, password: string): Promise<SignInResult> {
  const email = emailInput.trim().toLowerCase();
  const since = new Date(Date.now() - LOCKOUT_MINUTES * 60_000).toISOString();
  if (await overLimit(db, `login:${await visitorKey()}`, 30, LOCKOUT_MINUTES * 60_000)) {
    return { ok: false, error: `Too many attempts from this network. Please wait ${LOCKOUT_MINUTES} minutes.` };
  }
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
  await db.prepare("DELETE FROM login_failures WHERE email = ? OR at < ?").bind(email, since).run();

  // Two-step sign-in: a 6-digit code emailed to the staff member. If email is
  // not set up on this site, fall back to password only so nobody is locked out.
  if (messagingStatus().email) {
    const token = randomToken();
    await db
      .prepare("INSERT INTO login_challenges (token_hash, staff_id, code_hash, expires_at, created_at) VALUES (?, ?, '', ?, ?)")
      .bind(await sha256Hex(token), row.id, new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(), nowIso())
      .run();
    if (await sendLoginCode(db, row, token)) {
      (await cookies()).set(CHALLENGE_COOKIE, token, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/admin",
        maxAge: CODE_MINUTES * 60,
      });
      return { ok: true, staff: toStaff(row), needsCode: true, sentTo: maskEmail(row.email) };
    }
    await db.prepare("DELETE FROM login_challenges WHERE token_hash = ?").bind(await sha256Hex(token)).run();
    console.error("Sign-in code email failed; signing in with password only.");
  }

  await createSession(db, row.id);
  return { ok: true, staff: toStaff(row), needsCode: false };
}

/** The pending sign-in for this browser (after a correct password), or null. */
export async function pendingSignIn(db: D1Database): Promise<{ staff: Staff; email: string } | null> {
  const token = (await cookies()).get(CHALLENGE_COOKIE)?.value;
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT s.* FROM login_challenges c JOIN staff s ON s.id = c.staff_id
       WHERE c.token_hash = ? AND c.expires_at > ? AND c.attempts < ? AND s.active = 1`,
    )
    .bind(await sha256Hex(token), nowIso(), CODE_ATTEMPTS)
    .first<StaffRow>();
  return row ? { staff: toStaff(row), email: maskEmail(row.email) } : null;
}

export type CodeResult = { ok: true; staff: Staff } | { ok: false; error: string; expired?: boolean };

export async function verifyLoginCode(db: D1Database, codeInput: string): Promise<CodeResult> {
  const jar = await cookies();
  const token = jar.get(CHALLENGE_COOKIE)?.value;
  const expired = { ok: false as const, error: "This sign-in has expired. Please sign in again.", expired: true };
  if (!token) return expired;
  const tokenHash = await sha256Hex(token);
  const challenge = await db
    .prepare("SELECT staff_id, code_hash, attempts, expires_at FROM login_challenges WHERE token_hash = ?")
    .bind(tokenHash)
    .first<{ staff_id: number; code_hash: string; attempts: number; expires_at: string }>();
  if (!challenge || challenge.expires_at <= nowIso() || challenge.attempts >= CODE_ATTEMPTS) return expired;

  const code = codeInput.replace(/\D/g, "");
  if (code.length !== 6 || !hexEqual(await sha256Hex(`${code}:${token}`), challenge.code_hash)) {
    await db.prepare("UPDATE login_challenges SET attempts = attempts + 1 WHERE token_hash = ?").bind(tokenHash).run();
    const left = CODE_ATTEMPTS - challenge.attempts - 1;
    return left > 0 ? { ok: false, error: `That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.` } : expired;
  }

  await db.prepare("DELETE FROM login_challenges WHERE token_hash = ?").bind(tokenHash).run();
  jar.delete({ name: CHALLENGE_COOKIE, path: "/admin" });
  const staff = await db.prepare("SELECT * FROM staff WHERE id = ? AND active = 1").bind(challenge.staff_id).first<StaffRow>();
  if (!staff) return expired;
  await createSession(db, staff.id);
  return { ok: true, staff: toStaff(staff) };
}

/** Sends a new code for the pending sign-in (limited to a few per 15 minutes). */
export async function resendLoginCode(db: D1Database): Promise<boolean> {
  const token = (await cookies()).get(CHALLENGE_COOKIE)?.value;
  if (!token) return false;
  const row = await db
    .prepare("SELECT s.* FROM login_challenges c JOIN staff s ON s.id = c.staff_id WHERE c.token_hash = ? AND s.active = 1")
    .bind(await sha256Hex(token))
    .first<StaffRow>();
  if (!row || (await overLimit(db, `code:${row.id}`, 4, 15 * 60_000))) return false;
  const sent = await sendLoginCode(db, row, token);
  if (sent) (await cookies()).set(CHALLENGE_COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/admin", maxAge: CODE_MINUTES * 60 });
  return sent;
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

// ---------- Forgot password ----------

const RESET_MINUTES = 30;

export type ResetRequestResult = { ok: true; emailReady: boolean } | { ok: false; error: string };

/**
 * Emails a one-time reset link to an active staff member's own address.
 * Always gives the same answer whether or not the email has an account,
 * so the form cannot be used to find out who works at the studio.
 */
export async function requestPasswordReset(db: D1Database, emailInput: string): Promise<ResetRequestResult> {
  const email = emailInput.trim().toLowerCase();
  if (!messagingStatus().email) return { ok: true, emailReady: false };
  if (await overLimit(db, `reset:${await visitorKey()}`, 5, 15 * 60_000)) {
    return { ok: false, error: "Too many requests from this network. Please wait 15 minutes." };
  }
  if (!email || (await overLimit(db, `reset-email:${await sha256Hex(email)}`, 3, 60 * 60_000))) {
    return { ok: true, emailReady: true };
  }
  const row = await db.prepare("SELECT * FROM staff WHERE email = ? AND active = 1").bind(email).first<StaffRow>();
  if (!row) return { ok: true, emailReady: true };

  const token = randomToken();
  const now = nowIso();
  await db.batch([
    // Only the newest link works.
    db.prepare("DELETE FROM password_resets WHERE staff_id = ? OR expires_at < ?").bind(row.id, now),
    db
      .prepare("INSERT INTO password_resets (token_hash, staff_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await sha256Hex(token), row.id, now, new Date(Date.now() + RESET_MINUTES * 60_000).toISOString()),
  ]);
  const link = `${siteUrl()}/admin/reset?token=${encodeURIComponent(token)}`;
  const result = await sendEmail(
    row.email,
    "Reset your Studio Desk password",
    `Hello ${row.name.split(" ")[0]},\n\nSomeone asked to reset the password for your Lovely Fobie Studio Desk account. To choose a new password, open this link within ${RESET_MINUTES} minutes:\n\n${link}\n\nThe link works once. If you did not ask for this, you can ignore this email and your password stays the same.`,
  );
  if (result.status !== "sent") console.error("Password reset email failed:", result.detail);
  return { ok: true, emailReady: true };
}

/** The staff member a reset link belongs to, if the link is still good. */
export async function resetLinkStaff(db: D1Database, token: string): Promise<Staff | null> {
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT s.* FROM password_resets r JOIN staff s ON s.id = r.staff_id
       WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > ? AND s.active = 1`,
    )
    .bind(await sha256Hex(token), nowIso())
    .first<StaffRow>();
  return row ? toStaff(row) : null;
}

/** Sets a new password from a reset link, uses up the link and ends every sign-in. */
export async function resetPasswordWithLink(db: D1Database, token: string, password: string): Promise<Staff | null> {
  const staff = await resetLinkStaff(db, token);
  if (!staff) return null;
  const used = await db
    .prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ? AND used_at IS NULL")
    .bind(nowIso(), await sha256Hex(token))
    .run();
  if (!used.meta.changes) return null;
  await setPassword(db, staff.id, password, { keepCurrentSession: false, mustChange: false });
  await db.batch([
    db.prepare("DELETE FROM password_resets WHERE staff_id = ?").bind(staff.id),
    db.prepare("DELETE FROM login_failures WHERE email = ?").bind(staff.email),
  ]);
  return staff;
}
