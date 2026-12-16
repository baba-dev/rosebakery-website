# Visit Experience ("Two doors") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Visit page, the homepage finale branch links and the floating WhatsApp button the same choreographed motion and the same pink "Blush Atelier" look as the homepage.

**Architecture:** Generalize the homepage engine (`boot()` in `src/experience/index.ts`) to run a per-page module list. Add a Visit layout (immersive header, `.home` scope) and a `visit.ts` choreography module on the existing Lenis, GSAP and OGL stack. A shared `magnetic.ts` and `fab.ts` serve the door buttons, finale links and WhatsApp button. A brand guard test keeps all new code on the homepage's pink palette and typography.

**Tech Stack:** Astro 5 (static), GSAP 3 + ScrollTrigger, Lenis, OGL, Node test runner (`npm test`), Playwright e2e, build validators in `scripts/`.

**Spec:** `docs/superpowers/specs/2026-12-16-visit-experience-design.md`

## Global Constraints

- No new dependencies. Astro static output; site stays `noindex`; `npm run validate:build` budget gates must pass.
- **Brand match (user requirement, exact values).** All new UI sits inside the `.home` scope. Headings: Bodoni Moda italic 500 (`--font-display`); body: Manrope; Arabic: Noto Naskh Arabic 700 non-italic headings, Noto Sans Arabic body (the `:root[dir=rtl] .home` rules in `src/styles/experience.css`). Never use Cormorant Garamond or Jost.
- **Allowed palette (hex):** `#e9a3a9` (`--rose-bag`, primary pink), `#d297a1` (`--rose`), `#f6c8cb` (accent on dark), `#f8f5ec` (`--ivory`), `#f2e8cf` (`--cream`), `#1a1214` (`--ink`), `#6b5560` (muted), `#fff`. Forbidden in new code: `--forest`, `--green`, `--gold`, `--espresso`, `--flour`, `--cocoa`, `--terracotta`.
- Primary actions are the pink pill (`.btn.btn-light`: `#e9a3a9` on `#1a1214` text). Secondary actions are `.btn.btn-ghost`.
- Phone and email render with `dir="ltr"`. Arabic word splitting uses `splitWords()` (whitespace only, never letters).
- Touch targets at least 44px; visible focus; en/ar content-key parity; `wa.me` only as the plain contact link (no product text).
- Tiers: `full`, `lite`, `dom`, `css` as defined in `src/experience/capabilities.ts`. `css` (reduced motion or save-data) must be a complete, static, designed page.
- Branch visuals stay placeholder SVGs at `/media/placeholders/branch-<id>.svg`.

## Review Focus

1. Visit page with JavaScript disabled: every word, link and image visible and usable (nothing relies on JS to appear).
2. Arabic `/ar/visit/`: arch radius and slide direction mirror, phone number is not reordered, words are not split into letters.
3. Resize or orientation change while pinned: ScrollTrigger refreshes; no overlap, no stuck pin spacer.
4. Back/forward cache: visit → home → Back shows all door text visible (no stale `autoAlpha:0` after teardown).
5. `site.whatsapp` null or malformed: no WhatsApp button, no WhatsApp line, no throw, layout intact.

---

### Task 1: Brand guard and re-skin of existing contact UI

**Files:**
- Create: `tests/brand.test.mjs`
- Modify: `src/components/contact/ContactBlock.astro` (footer and finale variants), `src/components/contact/WhatsAppFab.astro`, `src/components/footer/SiteFooter.astro`, `src/content/site.ts`

**Interfaces:**
- Produces: `whatsappContactUrl(number?:string|null):string|null` (defaults to `site.whatsapp`); `tests/brand.test.mjs` exports nothing but scans `BRAND_FILES` (array of paths; later tasks append their files).

- [ ] **Step 1: Write failing tests** in `tests/brand.test.mjs`: `brand guard: no draft-palette tokens or fonts` (for each existing file in `BRAND_FILES`, assert no match for `/--(forest|green|gold|espresso|flour|cocoa|terracotta)\b|Cormorant|Jost/`); `brand guard: every hex colour is in the blush palette` (extract `/#[0-9a-fA-F]{3,8}\b/g`, assert each lowercased value is in the allowed set from Global Constraints). `BRAND_FILES` starts with ContactBlock, WhatsAppFab, SiteFooter. Add to `tests/content.test.mjs`: `whatsappContactUrl returns null for null, short and non-digit numbers` and `returns https://wa.me/96871718871 for the client number`.
- [ ] **Step 2: Run** `npm test` → Expected: brand tests FAIL (forest/gold/Cormorant found) and the `whatsappContactUrl` null test FAIL (no parameter).
- [ ] **Step 3: Re-skin.** Footer: `background:var(--ink)`, `color:var(--ivory)`, brand line in `var(--font-display)` italic; contact links use `.eyebrow`-style Manrope with underline draw on hover. FAB: `background:#e9a3a9; color:#1a1214; border:0`, shadow `0 14px 30px rgb(0 0 0/.25)`, hover lifts like `.btn:hover`. Finale variant links use `#f6c8cb` underline. Change `whatsappContactUrl` to take the optional `number` parameter.
- [ ] **Step 4: Run** `npm test && npm run build && npm run validate:build` → Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "Match contact UI to the blush brand; add brand guard test"`

### Task 2: Visit editorial content

**Files:**
- Modify: `src/content/home.ts`, `scripts/content-brief.mjs`, `tests/content.test.mjs`; regenerate `docs/content-brief.md` with `npm run brief`

**Interfaces:**
- Produces: `HomeContent.visit:{threshold:{eyebrow:Field;headline:[Field,Field];lede:Field;cue:Field};doorOne:{kicker:Field;body:Field};doorTwo:{kicker:Field;body:Field};reach:{title:Field;lede:Field}}` in both locales, all `status:'placeholder'`. Branch names, hours note and button labels stay in `site.ts` (`site.branches`, `contactCopy`).

- [ ] **Step 1: Write failing test** `visit content exists in both locales with two-line headline` in `tests/content.test.mjs`. The existing parity and placeholder tests must keep passing.
- [ ] **Step 2: Run** `npm test` → Expected: FAIL (`visit` undefined).
- [ ] **Step 3: Add the `visit` block** to the `HomeContent` type and both locales. Proposed EN copy: eyebrow "Two branches · Muscat", headline "Visit" / "us.", lede "Two doors in Muscat. Come in for something fresh from the oven.", cue "Scroll", doorOne kicker "Door one" with body "Choose your pieces and we will prepare the box.", doorTwo kicker "Door two" with the same style of body, reach title "Say hello.", lede "Message us on WhatsApp, or write to us." Arabic: provisional translations (needs native review). No factual claims beyond what the client supplied. Add a `visit` case to `where()` in `scripts/content-brief.mjs` ("Visit page").
- [ ] **Step 4: Run** `npm test && npm run brief` → Expected: PASS; `docs/content-brief.md` lists the Visit page fields.
- [ ] **Step 5: Commit** `git add -A && git commit -m "Add Visit page editorial content (placeholder, en/ar)"`

### Task 3: Per-page engine

**Files:**
- Create: `src/experience/pages.ts`, `tests/pages.test.mjs`
- Modify: `src/experience/index.ts`, `src/experience/gl/mount.ts`, `src/layouts/HomeLayout.astro`

**Interfaces:**
- Produces: `type PageId='home'|'visit'`; `const pageModules:Record<PageId,readonly string[]>` = `{home:['hero','chapters','collection','finale','fab'],visit:['visit','fab']}`; `pageOf(main:{dataset:{experiencePage?:string}}):PageId` (unknown or missing → `'home'`). No relative imports in `pages.ts` (tests import it directly).

- [ ] **Step 1: Write failing tests** in `tests/pages.test.mjs`: `pageOf defaults to home`, `pageOf reads visit`, `pageOf ignores unknown values`, `pageModules.visit contains visit and fab`.
- [ ] **Step 2: Run** `npm test` → Expected: FAIL (module missing).
- [ ] **Step 3: Implement.** In `index.ts` map module names to `mount` functions (`hero`, `chapters`, `collection`, `finale` as today, plus `visit` and `fab` added in Tasks 5 and 7; until then the map entries for them are no-op functions returning `()=>{}`) and iterate `pageModules[pageOf(main)]`. In `mount.ts` replace `document.querySelector('.home')` with `document.querySelector('[data-gl-host]')`; add `data-gl-host` to the `.home` div in `HomeLayout.astro`.
- [ ] **Step 4: Run** `npm test && npm run build && npm run validate:build` → Expected: PASS; homepage still boots (`npx playwright test tests/e2e/experience-boot.spec.ts --trace off --project=chromium`).
- [ ] **Step 5: Commit** `git add -A && git commit -m "Generalize experience boot to per-page module lists"`

### Task 4: Visit layout, markup and static design

**Files:**
- Create: `src/layouts/VisitLayout.astro`, `src/components/visit/Threshold.astro`, `src/components/visit/Door.astro`, `src/components/visit/Reach.astro`, `src/styles/visit.css`
- Modify: `src/components/home/HomeHeader.astro`, `src/pages/[slug].astro`, `src/pages/ar/[slug].astro`, `src/layouts/DraftPage.astro`, `src/components/contact/ContactBlock.astro` (remove the `visit` variant), `scripts/validate-build.mjs`, `tests/brand.test.mjs` (append new files to `BRAND_FILES`)

**Interfaces:**
- Consumes: `homeContent[locale].visit` (Task 2), `site.branches`, `contactCopy`, `whatsappContactUrl()`, `splitWords()`, `media`.
- Produces (DOM hooks Task 5 and 7 rely on): `<main data-experience="static" data-experience-page="visit" data-visit>`; threshold `<section data-threshold data-fab-after>` with `.hl > .line > .line-inner > .w` like `HomeHero`; each door `<section id="door-0|1" data-door="0|1" data-branch="<id>">` containing `.door-pin`, `.door-media` (`data-gl-scene="branch-<id>"`, an `<img>` of `branch.image`), `.door-copy` (`.eyebrow`, `h2.sh[data-split]` with `.w`, `.rule`, `.sp`, `.pin-glyph` SVG path, `.btn.btn-light` directions, `.btn.btn-ghost` map); `<section data-reach data-fab-tuck>` with `.reach-line` entries (WhatsApp first and primary, email, Instagram, Facebook). `HomeHeader` accepts optional `route?:string`: when set, nav hrefs become `/#…` (locale-prefixed) and the language link preserves the route.

- [ ] **Step 1: Write failing validator.** In `scripts/validate-build.mjs` replace the Visit assertions: each locale's `visit/index.html` must contain `data-experience-page="visit"`, exactly 2 `data-door=`, 2 `data-branch=`, one `data-threshold`, one `data-reach`, `data-gl-host`, both map URLs, both directions URLs, `https://wa.me/96871718871"`, `mailto:sales@rosebakery.co`, both social URLs, `href="/#collection"` (en) or `href="/ar/#collection"` (ar), and the language link to the other locale's `visit/`.
- [ ] **Step 2: Run** `npm run build && npm run validate:build` → Expected: FAIL on the new Visit assertions.
- [ ] **Step 3: Build the layout and components.** `VisitLayout` mirrors `HomeLayout` (imports `experience.css` then `visit.css`, wraps content in `<div class="home" data-gl-host>`, `HomeHeader route="visit"`, `SiteFooter`, runs `boot()`, no Preloader, no ReviewPanel). `[slug].astro` and `ar/[slug].astro` render `VisitLayout` for `slug==='visit'`, otherwise `DraftPage`. `visit.css` styles the static page in the homepage idiom: threshold uses the `.hero` tint recipe over `media.bakery`; doors use the arch radius `20rem 20rem 0 0` (mirrored with logical properties for RTL) with alternating `.chapter--dough`/`.chapter--finish` layouts on ivory/cream; reach uses the `.finale` overlay `rgb(40 12 22/.55)` over `media.finale` with large Bodoni italic lines; entry reveals for the `css` tier reuse the homepage `@supports (animation-timeline:view())` `pop` pattern; mobile stacks to one column under 768px.
- [ ] **Step 4: Run** `npm test && npm run build && npm run validate:build` → Expected: PASS (brand guard now covers all new files).
- [ ] **Step 5: Commit** `git add -A && git commit -m "Add immersive Visit layout and static design"`

### Task 5: Visit choreography

**Files:**
- Create: `src/experience/choreography/visit.ts`, `src/experience/choreography/burst.ts`, `tests/e2e/experience-visit.spec.ts`
- Modify: `src/experience/choreography/finale.ts` (use `burst.ts`), `src/experience/index.ts` (register `visit`), `tests/brand.test.mjs`

**Interfaces:**
- Consumes: Task 4 DOM hooks; `Ctx` from `ctx.ts`; `Particles` and `ctx.stage?.withPlane` as used in `chapters.ts`.
- Produces: `visit.mount(ctx:Ctx):Teardown`; `burst.petalBurst(ctx:Ctx):void` (extracted unchanged from the finale's petal block).

- [ ] **Step 1: Write failing e2e** in `tests/e2e/experience-visit.spec.ts`: `visit boots a motion tier` (`main[data-experience]` matches `/^(full|lite|dom)$/`); `desktop doors pin` (1280px: `.door-pin` ancestors include `.pin-spacer`); `both branch names become visible while scrolling`; `mobile 390 has no horizontal overflow and no pin spacer`; `reduced motion shows everything without js-experience`; `arabic visit mirrors the arch` (`/ar/visit/`: `.door-media` computed `border-start-end-radius` is the large radius for door one); `back from home keeps door text visible` (visit → `/` → `page.goBack()`, both `h2` visible); `visit has no axe violations` (same helper as `experience-a11y.spec.ts`).
- [ ] **Step 2: Run** `npx playwright test tests/e2e/experience-visit.spec.ts --project=chromium --trace off` (set `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium` if the pinned browser is missing) → Expected: FAIL.
- [ ] **Step 3: Implement `visit.mount`** following `chapters.ts` conventions: GSAP context, `ScrollTrigger` pins `top top` → `+=150%` (`+=100%` coarse pointer), `scrub:.6`, `invalidateOnRefresh`. Threshold: line-mask rise `y:46→0 autoAlpha`, stagger `.05`, then eyebrow, lede, cue. Each door: media `scale .72→1` with top radius `3rem→20rem` (mirrored for door two and for RTL via `ctx.dir`), copy-in identical to `copyIn()` in `chapters.ts`, pin glyph `strokeDashoffset: length→0`. Door two: the first door's image dissolves into the second with a DOM opacity crossfade always, plus the GL liquid transition (`uLiquid`, as in `fire`) when `ctx.stage?.withPlane` succeeds. Between doors, ease `.home` background `#f8f5ec` ↔ `#f2e8cf` (as `finish`). Reach: on `top 70%` once, call `petalBurst(ctx)`, cascade `.reach-line` (`y:30→0`, stagger `.12`, `power3.out`), set `data-arrived`. Under `(max-width:767px)` use `gsap.matchMedia` for unpinned batch reveals and a short scrubbed morph, no skew. Tiers `dom`/`css` follow `ctx.cfg`. Refresh on resize, orientationchange, load and `document.fonts.ready` as `chapters.ts` does; clean up everything in the returned teardown (Review Focus 3 and 4).
- [ ] **Step 4: Run** the e2e file again → Expected: PASS. Run `npm test` and `npm run build && npm run validate:build` → Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "Choreograph the Visit page"`

### Task 6: Magnetic helper and finale links

**Files:**
- Create: `src/experience/magnetic.ts`, `tests/magnetic.test.mjs`
- Modify: `src/components/contact/ContactBlock.astro` (finale variant wraps words in `.w`), `src/experience/choreography/finale.ts`, `src/experience/choreography/visit.ts`, `src/styles/experience.css` (underline draw), `tests/e2e/experience-chapters.spec.ts`

**Interfaces:**
- Produces: `pull(dx:number,dy:number,w:number,h:number,strength?:number,max?:number):{x:number;y:number}` (pure; `dx`,`dy` are pointer offsets from the element centre; defaults `strength=.35`, `max=12`; returns `{x:0,y:0}` when `w` or `h` is 0); `attachMagnetic(el:HTMLElement,ctx:Ctx):()=>void` (no-op unless a fine pointer and `ctx.tier!=='css'`).

- [ ] **Step 1: Write failing tests** in `tests/magnetic.test.mjs`: `centre pointer gives zero pull`, `pull is clamped to max`, `pull scales with strength`, `zero-size element gives zero`. Add e2e `finale branch links reveal and underline on hover` in `tests/e2e/experience-chapters.spec.ts` (links visible after arrival; hovering a link changes its `::after` scale via computed style or a `data-hover` attribute).
- [ ] **Step 2: Run** `npm test` → Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `magnetic.ts` (pointermove sets `gsap.quickTo` x/y, pointerleave returns to 0). Finale: stagger `.contact-finale .w` inside the existing arrival timeline; attach magnetic to each `.contact-finale a`. Visit: attach magnetic to each door's primary button. Underline draw reuses the `.home-nav a::after` recipe.
- [ ] **Step 4: Run** `npm test` and the chapters e2e → Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "Add magnetic pull and choreographed finale links"`

### Task 7: Floating WhatsApp button motion

**Files:**
- Create: `src/experience/fab.ts`, `tests/fab.test.mjs`
- Modify: `src/components/contact/WhatsAppFab.astro`, `src/components/home/HomeHero.astro` (add `data-fab-after` to the hero section), `src/experience/index.ts`, `tests/e2e/experience-visit.spec.ts`

**Interfaces:**
- Produces: `fabState(s:{pastIntro:boolean;reachInView:boolean}):'hidden'|'shown'|'tucked'` (pure: not past intro → `'hidden'`; reach in view → `'tucked'`; else `'shown'`); `fab.mount(ctx:Ctx):Teardown` (returns a no-op when `.wa-fab` is absent). The element carries `data-fab="hidden|shown|tucked"`; absence of the attribute means the engine is not running and the button is plainly visible.

- [ ] **Step 1: Write failing tests** in `tests/fab.test.mjs`: `hidden until the intro is passed`, `tucked while the reach section is in view`, `shown otherwise`. Add e2e: `fab is hidden at the top of the homepage and shown after the hero` (and unreachable by keyboard when hidden: `visibility:hidden`), `fab tucks away in the visit reach section`, `fab stays visible with reduced motion`.
- [ ] **Step 2: Run** `npm test` → Expected: FAIL.
- [ ] **Step 3: Implement.** `fab.mount` sets the initial `data-fab="hidden"`, waits for `ctx.ready`, then entrance `scale .6→1` with `back.out(1.7)`; `IntersectionObserver` on `[data-fab-after]` (past intro when its bottom is above the viewport) and `[data-fab-tuck]` (reach); runs `fabState`; adds an `is-pulsing` class once after the first show (removed on `animationend`); attaches magnetic on fine pointers. CSS: hidden and tucked use `opacity:0; visibility:hidden; transform:translateY(12px) scale(.9)`; label expands from the icon on hover and `:focus-visible` via `max-inline-size` transition; pulse ring is `#e9a3a9`; `prefers-reduced-motion` removes transitions.
- [ ] **Step 4: Run** `npm test` and the Visit and boot e2e files → Expected: PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "Choreograph the floating WhatsApp button"`

### Task 8: Verification, acceptance record and PR

**Files:**
- Create: `docs/superpowers/plans/2026-12-16-visit-acceptance.md`
- Modify: `docs/design-system.md` (one line: new UI follows the Blush Atelier tokens; brand guard test), `docs/search-discovery.md` only if metadata changed

- [ ] **Step 1: Run the full suite:** `npm test && npx astro check && npm run build && npm run validate:build` → Expected: all PASS, 0 type errors.
- [ ] **Step 2: Run e2e** `npx playwright test --project=chromium --trace off` → Expected: PASS. Record any failure with its output; do not skip tests.
- [ ] **Step 3: Visual pass.** Screenshot `/visit/` and `/ar/visit/` at 1280 and 390 wide (scrolled through each scene) and compare against the homepage chapters for pink, type and spacing; record findings.
- [ ] **Step 4: Write the acceptance record** in `docs/superpowers/plans/2026-12-16-visit-acceptance.md`: what was run, results, and the open items a person must judge on real hardware (frame rate, feel, phone pass, Arabic copy review).
- [ ] **Step 5: Commit, push, update PR #11** description to list the new motion work and the open items; keep it a draft.
