import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * The D1 database, or null when no Cloudflare context exists (e.g. during a
 * plain `next build`). Callers must treat null as "dashboard not connected"
 * and keep the public site working.
 *
 * Uses the sync lookup on purpose: on Cloudflare the worker sets the context,
 * and `next dev` sets it via initOpenNextCloudflareForDev (next.config.ts).
 * The async variant would try to start a local simulator anywhere else.
 */
export function getDb(): D1Database | null {
  try {
    return getCloudflareContext().env.DB ?? null;
  } catch {
    return null;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Ghana is UTC+0 all year, so the UTC date is the studio's local date. */
export function todayInGhana(): string {
  return new Date().toISOString().slice(0, 10);
}
