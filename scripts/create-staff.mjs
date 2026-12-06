#!/usr/bin/env node
/**
 * Creates a Studio Desk account (normally just the first owner; after that,
 * owners add people from /admin/team).
 *
 *   npm run admin:create -- --email owner@example.com --name "Eunice Fobi"            (local database)
 *   npm run admin:create -- --email owner@example.com --name "Eunice Fobi" --remote   (Cloudflare D1)
 *   options: --role owner|frontdesk (default owner)
 *
 * Prints a temporary password; the person must replace it at first sign-in.
 * Hashing matches src/lib/server/crypto.ts (PBKDF2-SHA256, 100k iterations).
 */
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    role: { type: "string", default: "owner" },
    remote: { type: "boolean", default: false },
  },
});

const email = values.email?.trim().toLowerCase();
const name = values.name?.trim();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
  console.error('Usage: npm run admin:create -- --email you@example.com --name "Your Name" [--role owner|frontdesk] [--remote]');
  process.exit(1);
}
if (!["owner", "frontdesk"].includes(values.role)) {
  console.error("--role must be owner or frontdesk");
  process.exit(1);
}

const words = ["palm", "moss", "kite", "reed", "sage", "dawn", "fern", "glow", "pearl", "silk", "wave", "leaf", "rose", "mint", "lily", "jade"];
const r = crypto.getRandomValues(new Uint32Array(4));
const password = `${words[r[0] % 16]}-${1000 + (r[1] % 9000)}-${words[r[2] % 16]}-${1000 + (r[3] % 9000)}`;

const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100_000 }, key, 256);
const hash = `pbkdf2$100000$${Buffer.from(salt).toString("base64")}$${Buffer.from(bits).toString("base64")}`;

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const sql =
  `INSERT INTO staff (email, name, role, password_hash, must_change_password, active, created_at) ` +
  `VALUES (${q(email)}, ${q(name)}, ${q(values.role)}, ${q(hash)}, 1, 1, ${q(new Date().toISOString())}) ` +
  `ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, must_change_password = 1, active = 1;`;

execFileSync("npx", ["wrangler", "d1", "execute", "DB", values.remote ? "--remote" : "--local", "--command", sql], {
  stdio: ["ignore", "ignore", "inherit"],
});

console.log(`\n${values.remote ? "Cloudflare" : "Local"} account ready for ${name} <${email}> (${values.role}).`);
console.log(`Temporary password: ${password}`);
console.log("Sign in at /admin/login and choose a new password.\n");
