/**
 * CSRF guard for public JSON endpoints: browsers always send Origin on
 * cross-site POSTs, so a request must come from this site's own pages.
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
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
