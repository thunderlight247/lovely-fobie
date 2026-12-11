/**
 * CSRF guard for public JSON endpoints. Browsers always send Origin on
 * cross-site POSTs, so a browser request must come from this site's own pages.
 * Requests with no Origin at all are not from a browser page (e.g. the
 * Lovely Fobie mobile app), so they cannot be cross-site forgeries and are
 * allowed; rate limits and server-side checks still apply to them.
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set([new URL(request.url).host]);
  const site = (process.env.SITE_URL ?? "").trim();
  if (site) {
    try {
      const h = new URL(site).host;
      allowed.add(h);
      allowed.add(h.startsWith("www.") ? h.slice(4) : `www.${h}`);
    } catch {
      /* ignore a malformed SITE_URL */
    }
  }
  return allowed.has(host);
}

export const FORBIDDEN_ORIGIN = { error: "This request must come from the Lovely Fobie website." };
