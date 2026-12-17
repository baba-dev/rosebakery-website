# Rose Bakery
Static-first bilingual cinematic bakery website for https://rosebakery.co. Astro and TypeScript, Cloudflare Free Workers Static Assets. The Maison reference defines composition, not identity.

## Development
Node 22; run `npm ci`, `npm run dev`, `npm run check`, `npm test`, `npm run build`, `npm run validate:build`. Install Playwright browsers with `npx playwright install --with-deps chromium firefox webkit`, then `npm run test:e2e`. Design laboratory: /__design-system/ in dev only.

Master PR preview: https://build-rose-bakery-rosebakery-website.imaad-masp.workers.dev/. Main remains the production holding page until final approval. Noindex applies to draft content. See docs/ for design, media, motion, localization, accessibility and deployment contracts.

## Homepage experience
The homepage is a complete static page first, with a progressive layer in `src/experience/`: capability tiers (`full`, `lite`, `dom`, `css`), Lenis smooth scroll on one clock with GSAP ScrollTrigger, one shared OGL canvas whose planes follow the page images, and choreography modules (hero, pinned chapters, collection rail, prestige and finale). Reduced motion and save-data get the static page. Design: `docs/superpowers/specs/2026-12-10-homepage-rebuild-design.md`; plan: `docs/superpowers/plans/2026-12-10-homepage-rebuild.md`.

All copy, prices and imagery are flagged demo content. Open any homepage with `?review` to outline every content block with its id and open the checklist panel. `npm run brief` regenerates `docs/content-brief.md`, the table of what the client must supply. `npm run validate:build` also enforces the first-screen JavaScript budget (120 kB gzip), sized images and no remote scripts or fonts.

## Ordering
A browser cart sends the whole pickup order to WhatsApp as one pre-filled message (`src/lib/cart.ts`, `src/lib/order.ts`, `src/experience/cart-ui.ts`). It stays hidden until menu items are marked `status: 'approved'` in `src/content/menu.ts` (and `site.whatsapp` is a real number). To try it before approval, run the demo build: `PUBLIC_CART_DEMO=1 npm run dev` (or `npx playwright test --project=cart`). Never set that variable in production. Design: `docs/superpowers/specs/2026-12-17-whatsapp-cart-design.md`.
