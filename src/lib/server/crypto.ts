/**
 * Web Crypto helpers that behave the same on Cloudflare Workers and Node.
 * Passwords: PBKDF2-SHA256, 100k iterations (the Workers maximum), 16-byte salt.
 * Stored as "pbkdf2$<iterations>$<salt b64>$<hash b64>".
 */

const encoder = new TextEncoder();
const ITERATIONS = 100_000;

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split("$");
  const iterations = Number(iter);
  if (scheme !== "pbkdf2" || !Number.isInteger(iterations) || !salt || !hash) return false;
  const actual = await pbkdf2(password, fromBase64(salt), iterations);
  return constantTimeEqual(actual, fromBase64(hash));
}

/** A dummy hash so unknown emails take as long as wrong passwords. */
export const DUMMY_PASSWORD_HASH = "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

export function randomToken(bytes = 32): string {
  const raw = crypto.getRandomValues(new Uint8Array(bytes));
  return toBase64(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256Hex(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

export async function hmacSha512Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

/** Compares two hex strings without leaking where they differ. */
export function hexEqual(a: string, b: string): boolean {
  return constantTimeEqual(encoder.encode(a.toLowerCase()), encoder.encode(b.toLowerCase()));
}

/** Readable temporary password, e.g. "kite-4827-moss-9135". */
export function temporaryPassword(): string {
  const words = ["palm", "moss", "kite", "reed", "sage", "dawn", "fern", "glow", "pearl", "silk", "wave", "leaf", "rose", "mint", "lily", "jade"];
  const r = crypto.getRandomValues(new Uint32Array(4));
  const word = (n: number) => words[n % words.length];
  const num = (n: number) => String(1000 + (n % 9000));
  return `${word(r[0])}-${num(r[1])}-${word(r[2])}-${num(r[3])}`;
}
