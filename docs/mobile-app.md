# Mobile app

The phone app lives in a separate project: `/media/light/Grace/lovely-fobie-app`
(Expo SDK 58). It uses this website as its backend.

- Read-only data: `GET /api/app/catalog` (`src/app/api/app/catalog/route.ts`).
  Public data only, CORS `*`, cached 1–5 minutes. Bump `version` on breaking
  changes and update the app's `src/lib/api.ts`.
- Bookings and payments reuse `/api/initialize-transaction` and
  `/api/verify-transaction`; the server always computes amounts.
- `sameOrigin()` (src/lib/server/request-guard.ts) allows requests with no
  Origin header (native apps) but still refuses other web origins.
- New app features: add endpoints under `src/app/api/app/` here first.
