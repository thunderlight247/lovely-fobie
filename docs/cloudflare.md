# Moving the site to Cloudflare

**Status (6 Dec 2026):** deployed to https://lovely-fobie.lovely-fobie-glam.workers.dev
with the D1 database, the Paystack secret and the owner account. Still to do:
the Paystack webhook URL (step 7) and the domain (step 8).

The site and the Studio Desk (`/admin`) run on Cloudflare Workers through
[OpenNext](https://opennext.js.org/cloudflare):

- **D1** (`DB`): staff accounts, bookings and payments
- **R2** (`MEDIA`): reserved for gallery and product photos (later phase)

Until the move, the site keeps working on Vercel: everything that needs the
database switches itself off there, and `/admin` shows "Not connected yet".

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

## Going live (once the Cloudflare account exists)

1. Sign in from this machine: `npx wrangler login`
2. Create the database, then paste the printed `database_id` into `wrangler.jsonc`:
   ```bash
   npx wrangler d1 create lovely-fobie
   ```
3. Photo bucket (only needed for the later gallery phase): enable R2 in the
   Cloudflare dashboard, then `npx wrangler r2 bucket create lovely-fobie-media`
   and uncomment `r2_buckets` in `wrangler.jsonc`.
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
8. When everything checks out, point the domain at the worker (Cloudflare
   dashboard → Workers → lovely-fobie → Settings → Domains & Routes). Keep
   Vercel running until this step is done, then remove the Vercel project.

## Later database changes

Add a new numbered file to `migrations/`, then run `npm run db:migrate:local`
and, when deploying, `npm run db:migrate:remote`.

## Prices & stock (Studio Desk → Prices)

- **Products**: online price (empty = WhatsApp orders only), in/out of stock, description.
  Setting a price turns on "Buy Now"; out of stock hides it.
- **Services & deposits**: the price text on each service page and the online deposit.
- **Price list**: every line on /pricing.

Edits are stored in D1 on top of the defaults in `src/lib/products.ts`,
`src/lib/site.ts` and `src/lib/price-list.ts`, and show on the website
immediately (pages that show prices render per request on Cloudflare; the
build scripts set `LF_RUNTIME=cloudflare` for this). Checkout always charges
the server-side price, and a payment is checked against the amount recorded
when its checkout started, so editing a price mid-payment is safe.

## Roles

- **Owner**: everything, including money totals and the Team page.
- **Front desk**: bookings, payments and product stock; no prices, totals or team settings.

People added from the Team page get a temporary password (shown once) and must
choose their own at first sign-in. Eight wrong passwords in 15 minutes locks
that email for 15 minutes.
