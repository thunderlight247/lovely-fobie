# Running the site on Cloudflare

**Live:** https://lovely-fobie.lovely-fobie-glam.workers.dev (Cloudflare only;
Vercel is no longer used).

## Deploying

Pushing to `main` on GitHub deploys automatically through Workers Builds
(Cloudflare dashboard → Workers & Pages → lovely-fobie → Settings → Builds):

| Setting | Value |
| --- | --- |
| Git repository | `thunderlight247/lovely-fobie`, branch `main` |
| Build command | `npm run build:cf` |
| Deploy command | `npm run deploy:cf` |
| Root directory | `/` (empty) |

`deploy:cf` applies new database migrations, then uploads the worker. From
this machine, `npm run deploy` does the same build + deploy by hand.

The site and the Studio Desk (`/admin`) run on Cloudflare Workers through
[OpenNext](https://opennext.js.org/cloudflare):

- **D1** (`DB`): staff accounts, bookings, payments, price and photo settings
- **R2** (`MEDIA`, bucket `lovely-fobie`): photos uploaded from the Studio Desk
- **Images** (`IMAGES`): resizes photos for each screen size

## Working locally (no account needed)

```bash
npm install
npm run db:migrate:local                                  # create the local tables
npm run admin:create -- --email you@example.com --name "Your Name"   # prints a temporary password
npm run dev                                               # http://localhost:3000/admin/login
```

`npm run dev` simulates D1 and R2 on this machine (data lives in `.wrangler/`).
`npm run preview` builds the real Cloudflare worker and runs it locally.

Put `PAYSTACK_SECRET_KEY=sk_test_…` in `.env.local` for `npm run dev`, and in
`.dev.vars` for `npm run preview`.

## Setting up from scratch (already done for the live site)

1. Sign in from this machine: `npx wrangler login`
2. Create the database, then paste the printed `database_id` into `wrangler.jsonc`:
   ```bash
   npx wrangler d1 create lovely-fobie
   ```
3. Enable R2 in the Cloudflare dashboard and create the photo bucket:
   `npx wrangler r2 bucket create lovely-fobie`
4. Create the tables and the owner account on Cloudflare:
   ```bash
   npm run db:migrate:remote
   npm run admin:create -- --email owner@example.com --name "Eunice Fobi" --remote
   ```
5. Add the Paystack key as a secret (paste it when asked; it is never stored in the code):
   ```bash
   npx wrangler secret put PAYSTACK_SECRET_KEY
   ```
6. Deploy: `npm run deploy`. Check the `*.workers.dev` address it prints.
7. In Paystack → Settings → API Keys & Webhooks, set the webhook URL to
   `https://<your-domain>/api/paystack/webhook`.
8. Optional custom domain: Cloudflare dashboard → Workers → lovely-fobie →
   Settings → Domains & Routes.

## Later database changes

Add a new numbered file to `migrations/`, then run `npm run db:migrate:local`
and, when deploying, `npm run db:migrate:remote`.

## Booking, payments and messages

- Booking is website-only (`/book`). Every booking is secured with 50% of the
  service price (the first "GHS …" amount in its price text, or the "Price for
  deposit" number in the Studio Desk). The online consultation is paid in full.
  WhatsApp is for support only.
- When Paystack confirms a payment (webhook or the client returning), the
  booking is confirmed automatically, the client gets a confirmation, and a paid
  online consultation unlocks the client's private page: the consultation form
  (answers show on the booking) and the three guides.
- Reminders: a cron trigger runs every 15 minutes (`custom-worker.ts` →
  `/api/cron/reminders`) and sends a reminder an hour before. Marking a visit
  completed lets staff approve a thank-you (book again + Google review link); nothing is sent without approval. Cancelled and no-show
  bookings text up to 5 people on the waiting list.
- Messages go by SMS (Arkesel) and email (Resend). Set them up once:
  ```bash
  npx wrangler secret put ARKESEL_API_KEY     # from arkesel.com → API keys
  npx wrangler secret put RESEND_API_KEY      # from resend.com → API keys
  npx wrangler secret put CRON_SECRET         # any long random text
  ```
  and set `EMAIL_FROM` (e.g. `Lovely Fobie <bookings@lovelyfobieghc.com>`) and
  `ARKESEL_SENDER_ID` (≤ 11 characters, approved by Arkesel) in `wrangler.jsonc`.
  Until then each message shows as "Not sent" on the booking.
- Studio Desk → Account shows the Arkesel SMS balance, texts that failed this
  week, and a test SMS. A failed text can be sent again from the booking page.

## Paystack fee

The customer pays Paystack's 1.95% fee (`src/lib/fees.ts`): GHS 50 is charged as
GHS 51, so the salon receives its full GHS 50. Keep "pass transaction fees to
customers" **off** in the Paystack dashboard, or customers pay the fee twice.
Payments keep both numbers: `amount_pesewas` / `paid_pesewas` (our price, used
for revenue) and `charge_pesewas` (what Paystack must report).

## Custom domain (lovelyfobieghc.com)

1. Cloudflare dashboard → Add a domain → `lovelyfobieghc.com` (Free plan).
2. Namecheap → Domain List → Manage → Nameservers → Custom DNS → paste the two
   Cloudflare nameservers. Wait until Cloudflare shows the domain as Active.
3. Add to `wrangler.jsonc`, then `npm run deploy`:
   `"routes": [{ "pattern": "lovelyfobieghc.com", "custom_domain": true }, { "pattern": "www.lovelyfobieghc.com", "custom_domain": true }]`
4. Set `SITE_URL` to `https://lovelyfobieghc.com`, and the Paystack webhook to
   `https://lovelyfobieghc.com/api/paystack/webhook`.

## Prices & stock (Studio Desk → Prices)

- **Products**: online price (empty = WhatsApp orders only), in/out of stock, description.
  Setting a price turns on "Buy Now"; out of stock hides it.
- **Services & deposits**: the price text on each service page and the online deposit.
- **Price list**: every line on /pricing, plus the bridal tiers, packages and
  add-ons on the bridal makeup page.

Edits are stored in D1 on top of the defaults in `src/lib/products.ts`,
`src/lib/site.ts`, `src/lib/price-list.ts` and `src/lib/bridal.ts`, and show on the website
immediately (pages that show prices render per request on Cloudflare; the
build scripts set `LF_RUNTIME=cloudflare` for this). Checkout always charges
the server-side price, and a payment is checked against the amount recorded
when its checkout started, so editing a price mid-payment is safe.

## Photos (Studio Desk → Photos, owner only)

Every photo on the site is a "slot" (list in `src/lib/image-slots.ts`): home
page sections, gallery, studio cards, price list, logo, guide covers, service
categories, and each product and service. "Replace photo" shrinks the photo in
the browser (max 2000 px, location data removed), stores it in R2 and shows it
on the site straight away; "Restore original" brings back the photo shipped
with the site. Uploaded photos are served at `/media/…` and resized per screen
by Cloudflare Images.

## Security

- **Two-step sign-in:** after the password, staff get a 6-digit code by email
  (10 minutes, 5 tries, a few resends). Staff accounts therefore need a real
  email address. If email is ever unavailable, sign-in falls back to password
  only (logged in Activity) so nobody is locked out.
- Passwords: PBKDF2-SHA256 (100k), min. 10 characters; 8 wrong passwords lock
  an email for 15 minutes; 30 attempts per network per 15 minutes.
- Sessions: random tokens (only hashes stored), HttpOnly + Secure cookies
  scoped to `/admin`, 7 days; password changes and deactivation end sessions.
- Payments: amounts are always computed on the server; Paystack results are
  verified with Paystack and webhooks must carry Paystack's signature.
- Abuse limits: 12 checkouts per network per hour, waiting-list and
  consultation-form limits; unpaid website bookings are cancelled after 2 hours.
- Headers: CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy,
  Permissions-Policy; `/admin` and private guide links are noindex/no-store.
- Secrets live only in Cloudflare (`wrangler secret put`), never in the code.

## Roles

- **Owner**: everything, including money totals and the Team page.
- **Front desk**: bookings, payments and product stock; no prices, totals or team settings.

People added from the Team page get a temporary password (shown once) and must
choose their own at first sign-in. Eight wrong passwords in 15 minutes locks
that email for 15 minutes.
