/**
 * Server-side Paystack helpers. Import only from route handlers: the secret
 * key is read from the environment and must never reach the browser.
 *
 * Set PAYSTACK_SECRET_KEY in .env.local for local dev, and on Cloudflare with
 * `npx wrangler secret put PAYSTACK_SECRET_KEY`. A test key (sk_test_…) keeps every payment in
 * Paystack's sandbox.
 */

const PAYSTACK_API = "https://api.paystack.co";

export class PaystackConfigError extends Error {}

export function getSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) {
    throw new PaystackConfigError("PAYSTACK_SECRET_KEY is not set.");
  }
  if (!/^sk_(test|live)_[A-Za-z0-9]+$/.test(key)) {
    throw new PaystackConfigError("PAYSTACK_SECRET_KEY does not look like a Paystack secret key.");
  }
  return key;
}

export function isTestKey(key: string): boolean {
  return key.startsWith("sk_test_");
}

type PaystackEnvelope<T> = { status: boolean; message: string; data?: T };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function call<T>(path: string, init: RequestInit = {}): Promise<{ ok: boolean; body: PaystackEnvelope<T> }> {
  const res = await fetch(`${PAYSTACK_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json: unknown = await res.json().catch(() => null);
  if (!isRecord(json) || typeof json.status !== "boolean") {
    return { ok: false, body: { status: false, message: "Unexpected response from Paystack." } };
  }
  return { ok: res.ok && json.status, body: json as PaystackEnvelope<T> };
}

export interface InitializeInput {
  email: string;
  /** Amount in pesewas (GHS × 100). */
  amount: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}

export async function initializeTransaction(input: InitializeInput) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amount,
      currency: "GHS",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
}

export interface VerifiedTransaction {
  status: string;
  reference: string;
  amount: number;
  /** What we asked for, when Paystack itself added its fee on top */
  requested_amount?: number | null;
  currency: string;
  paid_at: string | null;
  domain: "test" | "live";
  metadata: unknown;
  channel?: string;
  customer?: { email?: string };
}

export async function verifyTransaction(reference: string) {
  return call<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Paystack references we accept back from the browser. */
export const REFERENCE_PATTERN = /^[A-Za-z0-9._=-]{6,100}$/;

export function newReference(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
  return `LFG-${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}
