# Lovely Fobie Glam

Next.js 15 (App Router) + Tailwind CSS v4. No animation libraries: scroll reveals are CSS plus an IntersectionObserver.

    npm install
    npm run dev      # http://localhost:3000
    npm run lint     # type-check

- Design tokens live in `src/app/globals.css` (`@theme`). The reasoning behind them is in `rea-notes.md`.
- Site content (services, hours, policies, WhatsApp number) lives in `src/lib/site.ts`.
- Fonts (Frank Ruhl Libre and Raleway, OFL) are self-hosted from `src/app/fonts`.
- Paystack deposits use `PAYSTACK_SECRET_KEY` in `.env.local`. See `src/app/api/initialize-transaction/route.ts`.
