# Approved project decisions — 9 December 2026

- Replace existing website with holding page; preserve email DNS.
- Existing Rose Bakery logo and guidelines forthcoming; no invented permanent logo.
- English at `/`, Arabic at `/ar/`, logical CSS and RTL.
- Cinematic six-section homepage and dedicated inner pages.
- Entirely AI-generated media; do not represent synthetic imagery as verified premises or exact products.
- Product catalogue with WhatsApp ordering; no checkout or payments. No fake WhatsApp number.
- Premium GSAP, shared WebGL and cinematic video; progressive enhancement.
- Git-managed content, no CMS initially.
- Cormorant Garamond + Jost; Arabic fonts proposed Noto Naskh Arabic and Noto Sans Arabic.
- One master development PR, independently reviewable commits. Production holding page remains separate from unfinished development.
- Placeholder copy is editable. Never publish a made-up location, hours or contact detail as fact.
- Superseded 10 December 2026: the client has supplied no content, so invented placeholder content is allowed for the homepage rebuild. This covers product names and descriptions, prices, customer quotes, social handle and notable-order stories. Every invented item lives in the content files, carries `status: 'placeholder'`, and is replaced by real client content before launch. Invented testimonials and follower figures must never be treated as verified. The WhatsApp number stays a single configuration value, set to a real number by the client and never a made-up one, because a fake number would send real customers' messages to a stranger.
- Superseded 10 December 2026: the opt-in-only motion rules (B03, B04, `motion-contract.md`) are replaced for the homepage rebuild. Lenis smooth scroll, a preloader, scroll-scrubbed and pinned chapters, and OGL WebGL are now the default. Reduced motion, save-data and no-JS still fall back to the static page.
- Superseded 10 December 2026: the client has supplied a brand kit (logo, pink and cream palette, menu with OMR prices, `@rose.bakery`). The kit's wordmark is the logo, and its palette and menu are real data to be confirmed by the client. The green Maison look is dropped. Direction: Blush Atelier plus parallax scenes (see `docs/superpowers/specs/2026-12-10-homepage-rebuild-design.md`).
- AI-generated imagery continues for all media, not presented as verified premises or exact products.

## Routes (proposed)

English: /, /our-story/, /the-bakery/, /our-craft/, /catalogue/, /visit/. Arabic counterparts under /ar/. Catalogue detail routes /catalogue/[slug]/. Privacy and legal content pending actual business details.

## Release gates

CI, visual comparison, Arabic layout, accessibility, reduced motion, media performance, validated contact data, static hosting, HTTPS and DNS verification. Remove noindex only after launch approval. Added gate: no `placeholder` content may remain at launch.

## Ordering cart — 17 December 2026

- Visitors collect items in a browser-only cart (localStorage) and send one pre-filled WhatsApp message: items, total, name, pickup branch, pickup time and note. Pickup only; no payments, delivery or accounts. The customer presses send; nothing is sent automatically (that would need the paid WhatsApp Business API).
- Only items with `status: 'approved'` can be ordered, and only while `site.whatsapp` is a valid number. Until the client approves items, no cart controls render in production.
- Zero running cost: static site only. The free order log (a Cloudflare Worker plus D1) is the planned extension: add an `OrderSink` to `submitOrder` in `src/lib/order.ts`. The cart and message do not change; each order already carries a reference like `RB-4F7K`.
- `PUBLIC_CART_DEMO=1` is a build-time switch for the e2e demo build only. It is honoured only from the command line and then redirects the build to `dist-cart-demo/` (`scripts/demo-guard.mjs`), so it cannot ship by accident: set in a `.env` file the build throws, and set in the Cloudflare environment the deploy finds no `dist/`. `npm run validate:build` also fails if cart markup reaches `dist/`.
- Design: `docs/superpowers/specs/2026-12-17-whatsapp-cart-design.md`; plan: `docs/superpowers/plans/2026-12-17-whatsapp-cart.md`.
