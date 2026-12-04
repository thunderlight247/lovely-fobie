# REA notes — flourishcurls.com design study

Reference study used to restyle **Lovely Fobie Glam & Health Consult**. Only the
*design language* (layout rhythm, type scale, color roles, motion) is borrowed.
Flourish Curls' name, logo, photography, product data and copy are **not** reused.

## How this was captured

| Item | Value |
| --- | --- |
| Tool | REA `rea-agents@6.7.0` CLI → `capture-browser-scenario` (Playwright, launch mode) |
| Browser | Chromium 158.0.8127.88, headless, temporary profile |
| Date | 2026-12-04 |
| Runs | 1440×900 DOM + accessibility + network bodies (`ev_af2acc76…`); 1440×900 scroll screenshots (`ev_66f0b74b…`); 390×844 scroll screenshots (`ev_4eb6ee4c…`) |
| Actions | wait 5 s → `Escape` on `body` (closes newsletter modal) → repeated `PageDown` + 1.5 s waits, screenshot after each step |
| Environment | `reduced_motion: no-preference`, light scheme, service workers blocked |

Evidence labels used below: **[O]** observed in REA capture, **[I]** inferred,
**[?]** unknown / not captured.

### Limitations

- REA's MCP server is not registered in this Claude Code session, so the CLI was used directly. Captures are equivalent Evidence records but are not in an MCP session ledger.
- `base.css` (the main theme stylesheet) exceeded the 64 KiB body limit and was **not** captured. Values below come from the inline `:root` theme variables in the DOM plus the 30 smaller stylesheets that were captured.
- Screenshots are viewport-only. The desktop scroll stopped before the footer; the footer was read from the mobile screenshots and accessibility tree.
- Hover/focus states come from CSS variables, not from synthetic hover events. Scenario actions cannot hover.
- 692 of 1,320 network events were dropped by REA's retention budget (third-party scripts). This does not affect the layout findings.

## 1. Platform

- **[O]** Shopify Online Store 2.0, "Halo"-family theme (`shopify-section-halo-*`, `t/51/assets`). Third-party: Klaviyo (popup + flyout), Judge.me (stars), Shopify Inbox chat, GTM, Meta pixel.
- **[O]** Page width token `--body-custom-width-container: 1600px`; side gutters `--spacing-l-r: 40px` (sections use `--spacing-sides: 70px`).

## 2. Layout (homepage, top → bottom)

| # | Section (Shopify id suffix) | Background | Structure **[O]** |
|---|---|---|---|
| 0 | `announcement_bar` | plum `#714078` | Centered one-liner + small white "Claim Now" button |
| 1 | header (desktop) | white | 3 columns: left currency + "**Visit Us:** address" (italic bold label) · center logo + serif wordmark, wide tracking · right underlined search field, account, wishlist, cart with count bubbles |
| 1b | nav row | `#f3f3f7` light gray | Centered uppercase links, Raleway 14 px/700, wide tracking; "Contact Us" with icon at far right |
| 2 | `image_banner` hero | white → plum | Left: three-person photo bleeding off the left edge with line-art "hair contour" illustration behind. Right: H "For The Love Of Texture" (2 lines, centered), short paragraph, amber CTA ~300 px wide. **Wave** cuts the bottom into the plum band |
| 3 | `sticky_scrolling_banner` + `product_block` | plum, repeating faint "CURLS" word texture | Left (sticky while scrolling): H3 + paragraph + white CTA. Right: a column of white product cards that scroll past. Large cut-out portrait between them |
| 4 | `product_block` "Shop Flourish Products" | white | Serif centered H, 4-up product carousel, round prev/next arrows (ink circle), dot pagination in amber |
| 5 | `slide_show`/video block | `#f3f3f7` card with soft shadow | 2 columns: video thumbnail with play button · centered H3 "Ready For Your Best Hair Day?", copy, amber CTA |
| 6 | `ss_wave_2` | — | Soft gray wave divider (used 6× on the page) |
| 7 | ebooks block | `#f3f3f7` + dotted "CURLS" texture | Tablet mockups left, H2 "Get To Know Your Curls", amber CTA, then 4-up carousel |
| 8 | `custom_service_block` | `#f3f3f7` | Two tall slate `#555576` cards, image top, white serif title, white text, white "Learn More" button |
| 9 | `instagram_special` "Inside The Salon" | `#f3f3f7` | Centered H + copy, masonry photo grid (lazy-loaded, mostly blank at capture time **[O]**) |
| 10 | `spotlight_block` "Words From The Salon Chair" | `#f3f3f7` | 2-up quote carousel with arrows, centered amber CTA |
| 11 | `custom_service_block` "Hair Care Training" | plum, waves top + bottom | Two white cards, image top, serif title, amber "Learn More" |
| 12 | `video_block` academy | white | Eyebrow + big serif H left, paragraph right; video card with circular "Press Play" badge; amber "Enroll Now" |
| 13 | `image_banner` "The Woman Behind The Chair" | white | Founder story left (eyebrow, H3, bold sentence, copy, amber CTA), cut-out portrait right with the same line-art contour |
| 14 | `brand_slider` "As Featured In" | `#f3f3f7` | Centered H + copy, logo strip |
| 15 | footer | plum `#714078` | Newsletter sign-up (input + amber submit), round social icons, accordion "Helpful Links"/"Professionals" on mobile; brand block with address / phone / email icons; FDA disclaimer on a light band; payment icons; copyright bar |

**Persistent overlays [O]:** right-edge vertical amber tab "FREE Hair Porosity Guide" (Klaviyo), bottom-left plum pill "Join The Moisture Journey ×", bottom-right dark pill "Chat".

**Section rhythm [I]:** alternating white → plum → white → `#f3f3f7` → plum → white, with organic SVG waves at nearly every color change instead of hard edges. This alternation is the strongest part of the visual identity.

## 3. Typography

| Role | Font | Size / line-height | Weight | Other |
|---|---|---|---|---|
| Body **[O]** | Raleway | 18 px / 24 px | 400 | `letter-spacing: .02em` |
| Headings **[O]** | Frank Ruhl Libre | 52 px (section) | 400 | `letter-spacing: -.02em`, `text-transform: capitalize` |
| Hero heading **[O]** | Frank Ruhl Libre | 62/70 px desktop · 34/42 tablet · 52/1 mobile | 400 | color `#555576` |
| Page title **[O]** | Frank Ruhl Libre | 50 px | 400 | |
| Block titles **[O]** | Frank Ruhl Libre | 34 px (30 mobile) | 400 | |
| Sub-title / eyebrow **[O]** | Raleway | 20 px (18 mobile) | 700 | |
| Nav **[O]** | Raleway | 14 px | 700 | uppercase in screenshot |
| Buttons **[O]** | Raleway | 15 px | 600 | |
| Product title **[O]** | Raleway | 18/22 px | 400 | capitalize |
| Vendor / badge **[O]** | Raleway | 12 px | 400 | uppercase vendor |
| Price **[O]** | Raleway | 14 px | 600 | color plum |

**[O]** Fonts load from Google Fonts: `Frank Ruhl Libre 300–800` and `Raleway 300–800`.
Rebuild uses `next/font/google` (self-hosted at build, no layout shift).

## 4. Color palette (from `:root` theme variables)

| Token | Hex | Role **[O]** |
|---|---|---|
| plum | `#714078` | brand band, announcement bar, footer, prices, hover text (`--color-text2`) |
| plum-deep | `#491450` | "black" (`--color-black`) |
| amber-ink | `#37003e` | text on amber buttons |
| ink | `#555576` | body text, headings, slate cards (`--color-text`) |
| ink-hover | `#7878a0` | link / title hover |
| amber | `#e79f22` | primary CTA background, review stars |
| mist | `#f3f3f7` | nav row, alt sections, icon buttons |
| tint-10 / 20 / 30 / 50 | `#eeeef1` `#dddde4` `#ccccd6` `#aaaabb` | borders, dividers |
| grey | `#868686` / `#969696` / `#b8b8b8` | vendor, compare-at price |
| error | `#d93333` on `#fceeee` | |
| white | `#ffffff` | cards, page background |

## 5. Components and interaction

- **Primary button [O]:** amber bg + border, amber-ink text, 15 px/600, fixed ~300 px width on hero/feature blocks, slight radius (~3–4 px) and soft drop shadow. **Hover:** bg → white, text → plum, border → plum. Easing `cubic-bezier(.25,.46,.45,.94)`.
- **Secondary button on plum/slate [O]:** white bg, ink text; hover bg ink, text white.
- **Product card [O]:** white, square image on a lavender lower band (product photographed over a 2-tone background), centered title, amber stars + review count, plum price. Mobile adds a full-width amber "Add To Cart" bar under the image and a heart (wishlist) top-right.
- **Carousel [O]:** 4-up desktop / 2-up mobile, round ink arrow buttons on the edges, amber dot pagination.
- **Scroll reveal [O]** (`fade-up-animation.css`): elements start `opacity:.01; translateY(2rem)` and play `slideIn .6s cubic-bezier(0,0,.3,1)` once in view, staggered with `animation-delay: calc(var(--animation-order) * .1s)`. Fully disabled under `prefers-reduced-motion: reduce`.
- **Ambient motion [O]:** `.animate--ambient` images rotate slowly over 30 s (reduced-motion gated).
- **Durations [O]:** short .1 s, default .2 s, medium .3 s, long .5 s, extra-long .6 s.
- **Sticky header [O]:** on mobile a compact sticky bar (hamburger · search · logo · account · cart) replaces the 3-column header.
- **Newsletter modal [O]:** opens about 4 s after load, dismissed with Escape or "No, thanks". **[I]** Intrusive; not carried over.
- **Mobile footer [O]:** link groups collapse into accordions.

## 6. Section mapping (revision 2)

Revision 2 follows the reference homepage section by section. It was checked against it with side-by-side REA captures at the same scroll positions.

| Reference section | Lovely Fobie version | Assets |
|---|---|---|
| Announcement + 3-column header + grey nav row | Same layout: "Visit Us:" address · emblem + spaced serif wordmark · underlined search (searches treatments) + phone / WhatsApp / booking icons | `lf/logo-mark.png` (cropped from the client's logo) |
| Hero: cut-out group over contour art, plum wave | Same | `lf/hero-group.png` (background removed locally with rembg), `lf/contours.svg` (generated) |
| Sticky "best sellers" band + scrolling product cards | Same, pinned headline + cut-out portrait, "GLAM" texture | `lf/band-portrait.png`, product photos |
| "Shop … Products" carousel | Same, orders go to WhatsApp | `lf/product-*.jpg` (**temporary Flourish product photos, supplied by the client as placeholders**) |
| Video card "Ready for your best hair day?" | Same layout, client testimonial video | `videos/client-story.mp4` |
| E-book block (tablet mock-ups + carousel) | Treatments block with framed images | existing treatment images |
| Two slate cards | "Book on WhatsApp" / "Secure with a deposit" | |
| "Inside The Salon" gallery | "Inside The Studio": photos + muted looping clips | `lf/studio-*.jpg`, `videos/studio-*.mp4` |
| Plum "Hair Care Training" cards | Studio hours + salon policy cards | |
| "Woman behind the chair" | "Beauty That Starts With Health" + cut-out portrait | `lf/feature-portrait.png` |
| Footer newsletter | "Beauty tips on WhatsApp" (opens a chat, no backend) | |
| Side tab / promo pill / chat pill | "Book An Appointment" tab, "Shop Our Products" pill, WhatsApp chat pill (tab and pill dismissible per session) | |

Left out on purpose: star ratings and review counts (none exist yet), testimonial quotes, prices for the placeholder products ("Price on request").

## 7. What the rebuild takes (and what it leaves)

| Kept (design language) | Adapted for Lovely Fobie | Left out |
|---|---|---|
| Frank Ruhl Libre + Raleway pairing and type scale | Repeating word texture uses "GLAM", not "CURLS" | Flourish branding, logo, photos, copy, product data |
| plum / ink / amber / mist color roles | Pillar cards replace product cards; treatment carousel replaces product carousel | Newsletter modal, side "porosity" tab, flyout |
| Wave dividers between color bands | Two slate cards = "Book on WhatsApp" / "Secure with a deposit" | Cart, wishlist, currency, search |
| Amber CTA with hover inversion | Studio hours + policy replace testimonials (no reviews invented) | Third-party trackers |
| Slide-in-on-scroll, 0.1 s stagger, reduced-motion safe | WhatsApp floating pill styled like the "Chat" pill | GSAP / Lenis / framer-motion (CSS + IntersectionObserver instead) |
