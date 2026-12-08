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

## Roles

- **Owner**: everything, including money totals and the Team page.
- **Front desk**: bookings, payments and product stock; no prices, totals or team settings.

People added from the Team page get a temporary password (shown once) and must
choose their own at first sign-in. Eight wrong passwords in 15 minutes locks
that email for 15 minutes.
