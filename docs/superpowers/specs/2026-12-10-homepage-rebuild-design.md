# Rose Bakery homepage rebuild: design

Status: draft for approval, 10 December 2026. Direction chosen: "Blush Atelier + parallax scenes" (see the design canvas mockups).

## Intent and why

Rose Bakery wants a homepage that reads as the most chic, top-class bakery in Muscat, with a following of devoted, high-end customers. The site should compete for Awwwards-level recognition on its own originality, not by copying another site. By the bottom of the page a visitor is hungry, has seen the products presented beautifully, and can start a WhatsApp order.

Two inputs shape the look. The client supplied a brand kit (custom wordmark, pink and cream palette, menu card, packaging) and a layout reference of full-bleed photographic sections with parallax. The reference sets composition only, not identity. Identity comes from the brand kit.

## Goals

- A scroll-driven story told through one shared OGL (WebGL) layer, GSAP choreography and Lenis smooth scroll. Choreography and WebGL are pushed to the maximum on capable devices.
- A preloader that loads the first-screen assets and then performs the hero reveal.
- Pinned, scrubbed "chapters" with real WebGL scenes: dough, fire, finish.
- A collection section that shows products in a boutique-window manner and hands off to WhatsApp ordering.
- English at `/` and Arabic at `/ar/` with full RTL parity for layout and motion direction.
- Content, menu and prices live in git content files, with every unverified item flagged.

## Non-goals

- No checkout, payments or CMS.
- No audio.
- No inner pages in this project (our-story, the-bakery, catalogue and so on). They follow later and reuse the new components.
- No copying of any existing Awwwards site's layout, shaders or assets.

## Anti-goals (a failure even if it technically works)

- Content hidden or unreadable when JavaScript, WebGL or motion is unavailable.
- Scroll feeling heavy, jittery or trapped. The page must never block the user from leaving a pinned chapter.
- Arabic as a mirrored afterthought.
- Fabricated reviews, follower counts or press presented as real at launch.
- A fake WhatsApp number.

## Constraints

- Astro 5 static output on Cloudflare Workers Static Assets (free plan). No server runtime.
- Existing stack stays: Astro, TypeScript, GSAP 3.15.1 (already installed; ScrollTrigger ships with it), tests with `node --test` and Playwright plus axe.
- New dependencies, pinned: `ogl` and `lenis`. Nothing loads from remote hosts at runtime. Fonts self-hosted via Fontsource.
- All imagery is AI-generated or from the client's brand kit. AI imagery must not be presented as verified premises or exact products.
- Superseded decisions (recorded in `docs/project-decisions.md`): the opt-in-only motion rules from B03 and B04 and `motion-contract.md`, and the earlier native-WebGL-only rule.

## Look and typography (chosen: Blush Atelier)

- Palette from the brand kit: dusty rose `#D297A1`, bag pink `#E9A3A9`, cream `#F2E8CF`, ivory `#F8F5EC`, near-black `#1A1214`, plus a rose-gold foil gradient used sparingly on type and highlights.
- Display: Bodoni Moda italic. Body: Manrope. Both replace Cormorant Garamond and Jost for the homepage. The Arabic pairing (Noto Naskh Arabic for display, Noto Sans Arabic for body) is kept and re-tuned for the new weights.
- The real wordmark from the brand kit is the only logo. The ball in the wordmark's "R" is the signature motion motif: it bounces, trails and lands across the story.
- The green of the Maison reference is dropped.

## Approaches considered

1. **One fixed full-viewport OGL canvas behind the page** (recommended and chosen). Each image is a plane whose position is synced to its DOM element's rectangle every frame. All shader work shares one renderer, one texture cache and one render loop. It enables cross-section effects such as velocity-based distortion, shared particles and transitions between scenes. Trade-off: more engineering up front, and DOM and canvas must stay in sync under smooth scroll.
2. **One canvas per section** (the current B03 and B04 pattern). Simple isolation and easier fallback per section. Trade-off: many WebGL contexts, no cross-section effects, higher memory and a ceiling on how far the choreography can go.
3. **CSS and GSAP only, no WebGL.** Lightest and most robust. Trade-off: cannot deliver the depth, distortion and particle work the client asked for. It remains as the fallback tier, not the main path.

## Architecture

- **Scroll:** Lenis drives scroll. Its `raf` is driven from `gsap.ticker`, and `ScrollTrigger.update` runs on Lenis scroll events. One clock for everything.
- **Renderer:** a single OGL `Renderer` on a fixed, `pointer-events: none`, `aria-hidden` canvas. A `Scene` manager owns planes registered by `data-gl` hooks on DOM elements. Each plane reads its element's `getBoundingClientRect` and applies Lenis scroll plus velocity.
- **Scene shaders (all original):**
  - Depth parallax using the existing offline depth maps for the hero, story, pastry, bakery, ingredients and finale scenes.
  - Scroll-velocity distortion that bends images slightly while scrolling fast.
  - Rose-petal and flour particle systems as GPU instanced points, shared across sections.
  - A rose-gold foil sheen on the wordmark and display type.
  - A liquid-style transition between chapters.
  - A subtle cursor-reactive refraction on the collection cards (desktop only).
- **Choreography:** GSAP timelines per section, pinned and scrubbed by ScrollTrigger. Text reveals are split by words, and never by characters in Arabic. Direction of travel follows the document direction.
- **Preloader:** loads the hero textures and fonts, then hands off to the hero timeline. It is time-boxed (hard cap 3.5 s) and is skipped on repeat visits within the session and for reduced motion.
- **Components:** reuse `FullBleedSection`, `MediaStage`, `EditorialSplit` and the branding components where they fit. New components cover the chapter stage, collection cards, ticker and preloader. The six existing section components are replaced by the new section list below.

## Page choreography (English order; Arabic mirrors layout)

1. **Preloader:** the "R" ball drops, bounces and settles into the wordmark, then the wordmark foils and the page opens.
2. **Hero:** full-bleed depth-parallax scene, line-masked headline, petals and the bouncing ball, rotating badge.
3. **Ticker:** pastries, sambosas, rose latte, sweet bites, scrubbed by scroll velocity.
4. **Chapter I, Dough (pinned):** the arch image unveils and the flour particle layer builds as you scroll.
5. **Chapter II, Fire (pinned):** warm light moves across the scene, the pastry scene transitions in through the liquid effect.
6. **Chapter III, Finish (pinned):** glaze, cream and ribbon, the interior scene swings in on a curved mask.
7. **Prestige:** the ingredients panel, followed by a "Loved by Muscat" band. It shows only real, approved quotes. Until then it shows no quotes and a clearly bracketed placeholder is used in staging only.
8. **The Collection (pinned horizontal gallery):** each product enters like a boutique-window piece. Each carries an Order on WhatsApp action.
9. **Finale:** the bread-crust scene, the wordmark and a closing call to order.

## Content

- Real data from the brand-kit menu card, flagged "per brand kit, to be confirmed with the client": Butter Croissant 1.200, Chocolate Danish 1.500, Cheese Puff 0.900, Cinnamon Roll 1.300, Cheese Sambosa 0.300, Chicken Sambosa 0.400, Vegetable Sambosa 0.300, Spiced Beef Sambosa 0.450, Spanish Latte 1.800, Rose Latte 2.000, Iced Matcha 2.200, Fresh Orange Juice 1.500, Mini Cookies 0.600, Chocolate Brownies 1.200, Vanilla Cream Puffs 0.800. All in OMR, excluding tax. Instagram handle: `@rose.bakery`.
- Product and story photography is AI-generated. The strawberry danish and croissant scenes already exist. New product imagery is generated to match the pink palette.
- Story, chapter and ingredient copy is marked `[Copy to come]` and carries `status: 'placeholder'` in the content file.
- The WhatsApp number is one config value in `site.ts`. While it is `null`, Order actions show a clear "ordering opens soon" state. Nothing links to a made-up number.
- Quotes, follower figures and press are not invented for launch. The "Loved by Muscat" band is hidden at launch unless real quotes are supplied.
- Release gate: no `placeholder` content may remain at launch.

## Fallback ladder

1. Full: WebGL, Lenis, pinned chapters, particles.
2. Reduced GPU tier (detected by a short benchmark, small screens or low-memory hint): fewer particles, lower DPR cap, no distortion, still scrubbed.
3. Reduced motion or save-data: no Lenis, no pinning, no WebGL, CSS-only fades and static images.
4. No JavaScript or WebGL failure: fully readable static page, all text, links and images present.

On touch devices Lenis runs in native-scroll sync mode. Pinned chapters are shorter and avoid scroll-jacking.

## Performance and quality budgets

- First-screen JS under roughly 120 kB gzip including OGL, Lenis and GSAP core. The rest of the scenes load lazily as sections approach.
- LCP under 2.5 s on a mid-range phone, with the preloader never delaying real content. Hero poster is a real `<img>`.
- Canvas DPR capped at 1.5 desktop and 1.25 mobile. Pause rendering when the tab is hidden or sections are far off-screen. Dispose on context loss and on pagehide.
- Contrast, focus order, keyboard access and a visible skip link on every page state. Pinned sections remain reachable by keyboard.

## Testing

- Unit tests (`node --test`): content files, WhatsApp URL builder, preloader time-box, GPU tier selection, reduced-motion switch.
- Playwright: both locales, widths 320 to 2560, no-JS, reduced motion, save-data, WebGL-disabled, context loss, hidden tab, pinned chapter exit by keyboard, RTL direction of motion.
- axe accessibility on every state.
- Visual comparison on the static fallback and on selected scroll positions.
- Real-device performance check and final client sign-off are separate release gates.

## Decided by the user

- Direction: Blush Atelier plus parallax photographic scenes.
- Lenis, preloader, heavier pinned sequences and the maximum OGL and choreography level override the old motion rules.
- Invented placeholder content is allowed during development if clearly flagged and removed before launch.
- AI imagery continues. The brand kit's logo and palette are the identity.

## Left to the builder

- Exact timings, easing curves and shader parameters, within the budgets above.
- File layout for the new animation modules.
- The GPU-tier benchmark method.
- Arabic copy and typographic tuning, with a native-speaker review before launch.

## Open items for the client

- The real WhatsApp number and ordering hours.
- Confirmation of menu items and prices.
- Real quotes, press or a notable-orders story, if any exist.
- Approval of AI-generated product photography, and whether the hero scene should be regenerated in pink instead of green.
- The address and opening hours, which are not yet supplied.
