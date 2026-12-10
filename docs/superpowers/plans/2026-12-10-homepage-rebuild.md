# Rose Bakery Homepage Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage (`/` and `/ar/`) with a scroll-driven OGL, GSAP and Lenis experience in the Blush Atelier look, with complete flagged demo content so the client can see exactly what content to supply.

**Architecture:** The page is a complete, readable static Astro document first. A progressive `src/experience/` layer boots on top of it: capability tier, then Lenis plus GSAP ScrollTrigger on one clock, then a single fixed OGL canvas whose planes sync to DOM elements marked `data-gl`. Choreography modules mount against a shared context and each return a teardown. If any step fails, the static page stays visible.

**Tech Stack:** Astro 5, TypeScript strict, GSAP 3.15.1 (installed, includes ScrollTrigger), `ogl` and `lenis` (new, pinned exact), Fontsource, `node --test`, Playwright with axe.

**Spec:** `docs/superpowers/specs/2026-12-10-homepage-rebuild-design.md`

## Global Constraints

- Static output on Cloudflare Workers Static Assets; no server runtime, no remote runtime URLs (fonts, images, scripts all local).
- New dependencies are only `ogl`, `lenis`, `@fontsource/bodoni-moda`, `@fontsource/manrope`. Pin exact versions (no `^`) and name the versions in the commit message.
- English at `/`, Arabic at `/ar/` with logical CSS and RTL parity. Never split Arabic words into letters.
- Palette: rose `#D297A1`, bag pink `#E9A3A9`, cream `#F2E8CF`, ivory `#F8F5EC`, near-black `#1A1214`, rose-gold foil gradient used sparingly. Display Bodoni Moda italic, body Manrope; Arabic stays Noto Naskh Arabic (display) and Noto Sans Arabic (body).
- The real wordmark from the brand kit is the only logo. The "R" ball is the motion motif.
- Tiers: `full` (DPR cap 1.5), `lite` (DPR cap 1.25), `dom` (no WebGL), `css` (reduced motion or save-data: no Lenis, no pinning, no WebGL). No JavaScript means the static page.
- First-screen JS under 120 kB gzip. LCP image is a real `<img>`. Preloader hard cap 3.5 s and skipped for reduced motion and repeat visits in a session.
- Canvas is `pointer-events:none` and `aria-hidden`; pause when the tab is hidden or the stage is off-screen; dispose on context loss and `pagehide`.
- Placeholder content carries `status: 'placeholder'`. No invented quotes, follower counts or press. The WhatsApp number stays `site.whatsapp` (currently `null`); `dist` must contain no `wa.me/` until it is set. Release gate: no `placeholder` content may remain at launch.
- Old opt-in motion rules (B03, B04, `motion-contract.md`) are superseded for the homepage. Inner pages are out of scope.
- Verification commands: `npm test`, `npm run check`, `npm run build`, `npm run validate:build`, `npx playwright test <file> --project=chromium`.

## Review Focus

1. Arabic: `splitWords` and every headline animation keep Arabic words whole and animate from the inline-start side in RTL. Tested in Task 4 and Task 12.
2. WhatsApp: number `null`, malformed, or product not approved yields no link and a visible "Ordering opens soon" state; quantity outside 1 to 99 yields no link. Tested in Task 2 and Task 10.
3. Boot failure: if the experience module throws or WebGL is unavailable, all text, links and images stay visible and the page stays scrollable. Tested in Task 5 and Task 6.
4. Pinned chapters: keyboard Tab into a pinned section, Page Down, End and the skip link and `#collection` anchor all work; nothing traps scroll. Tested in Task 9.
5. Context loss and hidden tab: render loop stops, then resumes after restore; resize and orientation change during a pin refresh triggers. Tested in Task 7 (context loss, hidden tab) and Task 9 (refresh).

---

## File Structure

New:
- `src/experience/capabilities.ts`: `Tier`, `Env`, `selectTier`, `tierConfig`, `readEnv`. Pure except `readEnv`.
- `src/experience/split.ts`: `splitWords`. Pure.
- `src/experience/preload.ts`: `settleWithin`, `runPreloader`.
- `src/experience/scroll.ts`: Lenis, GSAP ticker and ScrollTrigger wiring.
- `src/experience/assets.ts`: `depthFor` over `media/generated/depth.json`.
- `src/experience/gl/stage.ts`, `textures.ts`, `particles.ts`, `shaders.ts`: the shared OGL layer.
- `src/experience/choreography/{hero,chapters,collection,finale}.ts`: one `mount(ctx)` each.
- `src/experience/index.ts`: `boot()`.
- `src/content/home.ts`: bilingual homepage copy, flagged. Pure, no relative imports.
- `src/content/menu.ts`: menu as `Product[]`.
- `src/components/home/*.astro`: `Preloader`, `HomeHero`, `Ticker`, `Chapter`, `Prestige`, `Collection`, `Finale`, `ReviewPanel`.
- `src/styles/experience.css`.
- `scripts/content-brief.mjs`, `scripts/validate-budget.mjs`.
- `docs/content-brief.md` (generated).

Modified: `package.json`, `src/styles/tokens.css`, `src/styles/fonts-en.css`, `src/content/catalogue.ts`, `src/layouts/HomeLayout.astro`, `scripts/validate-build.mjs`, `tests/tokens.test.mjs`.

Deleted (Task 3): `src/animation/{living-hero,hero-renderer,baking-story,story-renderer,local-video}.ts`, the six `src/components/sections/*.astro`, `tests/e2e/{living-hero,baking-story,motion}.spec.ts`. Keep `media.ts`, `ArtDirectedPicture`, `MediaStage` and the media pipeline.

Scene mapping (reuses the six existing generated scenes, so the existing media gates keep holding): hero = `hero`; Chapter I Dough = `story`; Chapter II Fire = `pastry`; Chapter III Finish = `bakery`; Prestige = `ingredients`; Finale = `finale`.

---

### Task 1: Dependencies, fonts, tokens

**Files:**
- Modify: `package.json`, `src/styles/tokens.css`, `src/styles/fonts-en.css`, `tests/tokens.test.mjs`, `package.json` script `test`

**Interfaces:**
- Produces: CSS custom properties `--rose`, `--rose-bag`, `--cream`, `--ivory`, `--ink`, `--foil`; font stacks `--font-display-en`, `--font-body-en`; `npm test` runs TS-importing tests via `node --experimental-strip-types --test tests/*.test.mjs`.

- [ ] **Step 1: Write the failing test** in `tests/tokens.test.mjs` (keep the existing test): `test('rose tokens',...)` asserts `tokens.css` matches `--rose: #d297a1`, `--rose-bag: #e9a3a9`, `--cream: #f2e8cf`, `--ivory: #f8f5ec`, `--ink: #1a1214` and contains `--foil:` with `linear-gradient`; and that `fonts-en.css` imports `bodoni-moda` and `manrope`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL on the new test.
- [ ] **Step 3: Install** `npm i --save-exact ogl lenis @fontsource/bodoni-moda @fontsource/manrope`; add the tokens and font imports (Bodoni Moda 500 and 700 italic, Manrope 400, 500, 700); change the `test` script to use `--experimental-strip-types`.
- [ ] **Step 4: Run** `npm test && npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add rose tokens, fonts, ogl and lenis` (name the installed versions).

### Task 2: Content model, menu and WhatsApp states

**Files:**
- Create: `src/content/home.ts`, `src/content/menu.ts`, `tests/content.test.mjs`
- Modify: `src/content/catalogue.ts` (extend `Category` to `'pastries'|'sambosas'|'drinks'|'sweet-bites'`)

**Interfaces:**
- Produces:
  - `type Status='placeholder'|'approved'`; `interface Field {text:string;status:Status}`.
  - `homeContent: Record<'en'|'ar', HomeContent>` where every leaf is a `Field`, with identical keys in both locales.
  - `placeholderFields(): {id:string;locale:'en'|'ar';text:string}[]` (id is a dotted path such as `hero.headline.0`).
  - `menuItems: Product[]` (type from `catalogue.ts`), `formatOmr(amount:number, locale:'en'|'ar'): string`.
- Consumes: `whatsappOrder(product, quantity, locale)` and `site.whatsapp` from existing files.

Demo copy to write into `home.ts` (English; write Arabic drafts under the same ids, all `placeholder`, for native review):

| id | English |
|---|---|
| `hero.eyebrow` | Rose Bakery · Muscat |
| `hero.headline` | Muscat's most / beautifully / baked things. |
| `hero.lede` | Pastries, sambosas and rose lattes, made by hand and wrapped like gifts. |
| `hero.cta` / `hero.ctaStory` | Order on WhatsApp / Follow the story |
| `ticker` | Butter croissants · Spiced sambosas · Rose latte · Vanilla cream puffs |
| `chapter.dough` | I · Dough / Patience, folded. / Long rests, cold butter and hands that know when to stop. |
| `chapter.fire` | II · Fire / First light, first tray. / The ovens wake before the city does. Gold edges, shattering layers, the sound of a perfect crust. |
| `chapter.finish` | III · Finish / Wrapped like a gift. / Rose glaze, a ribbon of cream, a box worth keeping. |
| `prestige` | Made for people who notice. / A small house with devoted regulars. Reserve your box and taste why. |
| `collection` | The Collection / Choose your pieces and we will prepare the box. Order on WhatsApp in three taps. |
| `collection.soon` | Ordering opens soon |
| `finale` | Taste the rose. / Order on WhatsApp / [Address to come] |

Menu items (15) with prices exactly as in the design doc's Content section; all `status:'placeholder'` until the client confirms. Slugs are kebab-case of the English name.

- [ ] **Step 1: Write failing tests** in `tests/content.test.mjs`:
  - `en` and `ar` have identical key sets (`deepKeys(homeContent.en)` deep-equals `deepKeys(homeContent.ar)`).
  - every leaf has `status` in `['placeholder','approved']`; `placeholderFields().length > 40`.
  - `menuItems.length === 15`; `formatOmr(1.2,'en') === 'OMR 1.200'`; `formatOmr(0.45,'en') === 'OMR 0.450'`; `formatOmr(1.2,'ar') === '١٫٢٠٠ ر.ع.'`.
  - `whatsappOrder(menuItems[0],1,'en') === null` while `site.whatsapp` is `null`; quantity `0` and `100` return `null`.
  - no text field contains `http`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the two content files with the signatures above. `formatOmr` uses `Intl.NumberFormat` with `minimumFractionDigits:3` (`en`), and `ar-OM-u-nu-arab` plus the suffix ` ر.ع.` (`ar`). `home.ts` has no relative imports.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: bilingual demo content and menu with placeholder flags`.

### Task 3: Static homepage (works with no JavaScript)

**Files:**
- Create: `src/components/home/{Preloader,HomeHero,Ticker,Chapter,Prestige,Collection,Finale}.astro`, `src/styles/experience.css`
- Modify: `src/layouts/HomeLayout.astro`, `scripts/validate-build.mjs`
- Delete: files listed under "Deleted" in File Structure.

**Interfaces:**
- Consumes: `homeContent`, `menuItems`, `formatOmr`, `whatsappOrder`, `media`, `ArtDirectedPicture`, `MediaStage`.
- Produces: stable DOM hooks for later tasks. Root `<main id="main" data-experience="static">`. Sections: `#hero [data-gl-scene=hero]`, `#chapter-dough`, `#chapter-fire`, `#chapter-finish` (each `[data-chapter]` with `[data-gl-scene]`), `#prestige`, `#collection` containing `[data-gallery]` and `[data-card]` items, `#finale`. Headline words are wrapped by the server as `<span class="w">` per word. Each Order control is `<a data-order>` when `whatsappOrder` returns a URL, otherwise a `<span data-order-soon>` showing `collection.soon`. Elements carry `data-content-id="<dotted id>"` for the review mode (Task 13). Preloader markup is `[data-preloader]` and starts hidden unless `.js-experience` is on `<html>`.

- [ ] **Step 1: Update `validate-build.mjs`** (the failing test): depth, layer, plate and motion URLs may appear in HTML only inside `data-gl-depth` attributes; assert both locales contain `data-chapter` three times, `#collection`, 15 `data-card`, 15 order controls, `data-order-soon` count 15 while the number is null, and still no `wa.me/`.
- [ ] **Step 2: Run** `npm run build && npm run validate:build`. Expected: FAIL (old page).
- [ ] **Step 3: Build the components and CSS.** Static design per the mockup: full-bleed photographic scenes, arch, curved panel, ticker; scroll-driven CSS parallax and fades inside `@supports (animation-timeline:view())`; `prefers-reduced-motion` removes all animation. Logical properties only; RTL mirrors layout. Rewrite `HomeLayout.astro` to compose the new sections for both locales. Delete the old files and retire the three old e2e specs.
- [ ] **Step 4: Run** `npm run check && npm run build && npm run validate:build`. Expected: PASS. Open `dist/index.html` and `dist/ar/index.html`; all text is present with JavaScript disabled.
- [ ] **Step 5: Commit** `feat: static Blush Atelier homepage with demo content`.

### Task 4: Capability tiers and word splitting

**Files:**
- Create: `src/experience/capabilities.ts`, `src/experience/split.ts`, `tests/capabilities.test.mjs`, `tests/split.test.mjs`

**Interfaces:**
- Produces:
  - `type Tier='full'|'lite'|'dom'|'css'`
  - `interface Env {reducedMotion:boolean;saveData:boolean;webgl:boolean;deviceMemory?:number;cores?:number;width:number;coarsePointer:boolean}`
  - `selectTier(env:Env):Tier`
  - `interface TierConfig {dprCap:number;particles:number;distortion:boolean;pin:boolean;lenis:boolean;gl:boolean}`
  - `tierConfig(tier:Tier):TierConfig`; values: full `{1.5,1200,true,true,true,true}`, lite `{1.25,300,false,true,true,true}`, dom `{1,0,false,true,true,false}`, css `{1,0,false,false,false,false}`.
  - `readEnv(win:Window):Env` (browser only).
  - `splitWords(text:string):string[]`.
- Rules: `reducedMotion||saveData` gives `css`; else `!webgl` gives `dom`; else `lite` if `(coarsePointer && width<768) || (deviceMemory!==undefined && deviceMemory<=4) || (cores!==undefined && cores<=4)`; else `full`. Both modules have no relative imports.

- [ ] **Step 1: Write failing tests:** the four tier outcomes above (including reduced motion beating everything); `tierConfig('full').dprCap === 1.5`, `tierConfig('lite').dprCap === 1.25`; `splitWords('Muscat\'s most beautifully')` returns 3 words; `splitWords('أجمل المخبوزات في مسقط')` returns exactly `['أجمل','المخبوزات','في','مسقط']`; `splitWords('  a   b ')` returns `['a','b']`; `splitWords('')` returns `[]`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** both modules. `readEnv` reads `matchMedia('(prefers-reduced-motion: reduce)')`, `navigator.connection?.saveData`, `deviceMemory`, `hardwareConcurrency`, `(pointer: coarse)`, and probes WebGL once with a throwaway canvas that it then releases.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: capability tiers and word splitting`.

### Task 5: Scroll core and safe boot

**Files:**
- Create: `src/experience/scroll.ts`, `src/experience/index.ts`, `tests/e2e/experience-boot.spec.ts`
- Modify: `src/layouts/HomeLayout.astro` (loads `index.ts`), `src/styles/experience.css`

**Interfaces:**
- Produces:
  - `interface ScrollHandle {lenis:Lenis|null;scrollTo(target:string|number,opts?:{immediate?:boolean}):void;onScroll(cb:(y:number,velocity:number)=>void):()=>void;destroy():void}`
  - `createScroll(cfg:TierConfig):ScrollHandle`: Lenis driven by `gsap.ticker`, `gsap.ticker.lagSmoothing(0)`, `ScrollTrigger.update` on Lenis scroll; `lenis:null` when `cfg.lenis` is false. Touch uses native-scroll sync.
  - `interface Ctx {tier:Tier;cfg:TierConfig;stage:GLStage|null;scroll:ScrollHandle;locale:'en'|'ar';dir:'ltr'|'rtl'}`; `type Teardown=()=>void`.
  - `boot():Promise<void>`: sets `data-experience` on `<main>` to `tier` once ready; adds `js-experience` to `<html>` only after the tier is chosen; wraps everything in try/catch and on failure removes `js-experience`, destroys scroll and sets `data-experience="static"`.
  - `#anchor` links call `scroll.scrollTo`.

- [ ] **Step 1: Write the failing e2e** `experience-boot.spec.ts`: with `prefers-reduced-motion: reduce`, `main[data-experience]` is `css` and the page is scrollable; normal run reaches `full` or `lite`; clicking the skip link and a `#collection` link moves `scrollY` and the target is in view; with `page.route` aborting the experience chunk, `data-experience` is `static` and the hero headline is visible.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/experience-boot.spec.ts --project=chromium`. Expected: FAIL.
- [ ] **Step 3: Implement** `scroll.ts` and `index.ts` per the interfaces; `boot` is a no-op for `css` tier beyond setting the attribute.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: lenis and gsap scroll core with safe boot`.

### Task 6: Preloader

**Files:**
- Create: `src/experience/preload.ts`, `tests/preload.test.mjs`
- Modify: `src/components/home/Preloader.astro`, `src/experience/index.ts`, `tests/e2e/experience-boot.spec.ts`

**Interfaces:**
- Produces:
  - `settleWithin(tasks:Promise<unknown>[], capMs:number):Promise<'complete'|'timeout'>` (pure, no relative imports).
  - `runPreloader(root:HTMLElement, assets:string[], tier:Tier):Promise<'complete'|'timeout'|'skipped'>`: skips for `css` tier and when `sessionStorage['rose:seen']` is set (guarded by try/catch); preloads `assets` (hero image, wordmark, fonts via `document.fonts.ready`); cap `PRELOAD_CAP_MS = 3500`; plays the R-ball drop and settle into the wordmark, then returns; never leaves `[data-preloader]` visible after returning.
  - Hero choreography waits for the returned promise.

- [ ] **Step 1: Write failing tests:** `settleWithin([Promise.resolve(1)],50)` resolves `'complete'`; `settleWithin([new Promise(()=>{})],50)` resolves `'timeout'` within 200 ms; `settleWithin([],50)` resolves `'complete'`. E2E: first load shows the preloader then removes it within 4 s; second navigation in the same session never shows it; reduced motion never shows it; blocking the hero image still removes the preloader by 4 s.
- [ ] **Step 2: Run** `npm test` and the e2e file. Expected: FAIL.
- [ ] **Step 3: Implement** `preload.ts` and the markup. Animate with a GSAP timeline.
- [ ] **Step 4: Run** both. Expected: PASS.
- [ ] **Step 5: Commit** `feat: time-boxed preloader with R-ball handoff`.

### Task 7: GL stage core and hero parallax plane

**Files:**
- Create: `src/experience/gl/{stage,textures,shaders}.ts`, `src/experience/assets.ts`, `tests/e2e/experience-gl.spec.ts`
- Modify: `src/experience/index.ts`, `src/styles/experience.css`

**Interfaces:**
- Produces:
  - `depthFor(scene:SceneId, variant:'desktop'|'mobile'|'rtl'):string|null` reading `media/generated/depth.json`.
  - `interface PlaneOptions {element:HTMLElement;src:string;depth?:string;grade?:'rose'|'none';velocity?:boolean}`
  - `interface PlaneHandle {setProgress(p:number):void;setUniform(name:string,value:number):void;remove():void}`
  - `class GLStage {constructor(canvas:HTMLCanvasElement,cfg:TierConfig); add(o:PlaneOptions):Promise<PlaneHandle>; setScroll(y:number,velocity:number):void; start():void; stop():void; dispose():void; get contextLost():boolean}`
  - `loadTexture(src:string):Promise<Texture>` with a cache keyed by URL and AbortController support.
- Behaviour: one OGL `Renderer` on a fixed canvas, DPR capped at `cfg.dprCap`, planes follow `getBoundingClientRect` each frame; depth-weighted parallax using the existing depth maps; a `rose` colour grade that shifts the green hero silk toward rose pink; once a plane is ready the element gets `data-gl-ready` and its `<img>` fades to `opacity:0` (keep it in the DOM for alt text and fallback). The loop stops when `document.hidden` or when no plane is near the viewport, and restores on `webglcontextrestored`; on `webglcontextlost` it calls `preventDefault` and flips `contextLost`; texture failure removes `data-gl-ready` for that plane only.

- [ ] **Step 1: Write failing e2e:** with the experience on, `canvas[data-gl]` exists, is `aria-hidden`, `pointer-events:none`, and its `devicePixelRatio`-scaled width is at most `1.5 * innerWidth`; hero element gets `data-gl-ready`; dispatching `webglcontextlost` on the canvas sets `data-gl-state="lost"` and `contextrestored` sets `"running"`; emulating `document.hidden` stops frames (frame counter attribute `data-gl-frames` stops increasing); aborting the depth request still leaves the hero image visible.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/experience-gl.spec.ts --project=chromium`. Expected: FAIL.
- [ ] **Step 3: Implement** the files above. The stage exposes `data-gl-state` (`running|paused|lost`) and `data-gl-frames` on the canvas for tests only.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: shared OGL stage with depth parallax and rose grade`.

### Task 8: Shader effects and particles

**Files:**
- Create: `src/experience/gl/particles.ts`
- Modify: `src/experience/gl/{stage,shaders}.ts`, `tests/e2e/experience-gl.spec.ts`

**Interfaces:**
- Produces:
  - `PlaneHandle.setUniform` accepts `uLiquid` (0 to 1 liquid transition between the current and next scene texture), `uVelocity`, `uFoil`.
  - `class Particles {constructor(stage:GLStage,kind:'petals'|'flour',count:number); setIntensity(n:number):void; dispose():void}` as GPU instanced points; count clamps to `cfg.particles`.
  - Velocity distortion is active only when `cfg.distortion` is true; the foil sheen is a shader pass for the wordmark texture.

- [ ] **Step 1: Write failing e2e:** `full` tier builds particles (`data-gl-particles` attribute equals the clamped count, never above 1200); forcing the `lite` tier reports at most 300 and no distortion (`data-gl-distortion="off"`); scrolling quickly raises `uVelocity` then it decays to 0 within 1 s of stopping.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement** shaders and `Particles`. Dispose releases buffers and programs.
- [ ] **Step 4: Run** the file. Expected: PASS.
- [ ] **Step 5: Commit** `feat: liquid transition, velocity distortion, foil and particles`.

### Task 9: Hero, ticker and pinned chapters

**Files:**
- Create: `src/experience/choreography/{hero,chapters}.ts`, `tests/e2e/experience-chapters.spec.ts`
- Modify: `src/experience/index.ts`, `src/experience/split.ts` consumers

**Interfaces:**
- Consumes: `Ctx`, `Teardown`, `GLStage`, `splitWords`.
- Produces: `mount(ctx:Ctx):Teardown` from each file. Hero: line-masked headline by word, bouncing R-ball, petals, badge, ticker speed linked to scroll velocity. Chapters: three ScrollTrigger pins (`#chapter-dough`, `#chapter-fire`, `#chapter-finish`), each scrubbed over about 150 vh; Dough builds the arch and flour particles, Fire runs the liquid transition into the pastry scene, Finish swings the interior scene in on a curved mask. Pins use `pinSpacing:true`, `anticipatePin:1`, are disabled when `cfg.pin` is false, and `ScrollTrigger.refresh()` runs on resize and `orientationchange`.

- [ ] **Step 1: Write failing e2e:** hero headline words are visible 2.5 s after boot; each chapter is pinned while in range (computed `position:fixed` on its pin wrapper at mid-range scroll) and unpinned after; pressing `End` reaches the footer; `Tab` into a focusable link inside a pinned chapter scrolls it into view; `PageDown` x N reaches the collection; `css` tier has no pinned elements.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement** both modules and register them in `boot()` after the preloader resolves.
- [ ] **Step 4: Run** the file. Expected: PASS.
- [ ] **Step 5: Commit** `feat: hero choreography and pinned chapters`.

### Task 10: Collection gallery and WhatsApp states

**Files:**
- Create: `src/experience/choreography/collection.ts`, `tests/e2e/experience-collection.spec.ts`
- Modify: `src/experience/index.ts`, `src/components/home/Collection.astro`

**Interfaces:**
- Produces: `mount(ctx:Ctx):Teardown`. Horizontal pinned gallery of the 15 `[data-card]` items on desktop `full`/`lite` tiers; vertical grid with fade-ins on `dom`, `css` and widths under 768 px. Cards tilt toward the pointer (fine pointers only). The Order control reads `data-order` or `data-order-soon` from the server markup; the code never builds a URL.

- [ ] **Step 1: Write failing e2e:** 15 cards; each shows an OMR price in the page language; with the number `null` every order control is a `span[data-order-soon]` with the text "Ordering opens soon" (EN) or the Arabic equivalent, and no `a[href*="wa.me"]` exists; on a 390 px viewport the gallery is vertical and nothing overflows horizontally.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement** the module and update the markup states.
- [ ] **Step 4: Run** the file. Expected: PASS.
- [ ] **Step 5: Commit** `feat: pinned collection gallery with ordering states`.

### Task 11: Prestige, finale and cursor refraction

**Files:**
- Create: `src/experience/choreography/finale.ts`
- Modify: `src/components/home/{Prestige,Finale}.astro`, `src/experience/index.ts`, `tests/e2e/experience-chapters.spec.ts`

**Interfaces:**
- Produces: `mount(ctx:Ctx):Teardown`. Prestige: curved-panel reveal with ingredients scene. Quotes band renders only when `homeContent.<locale>.quotes` has an `approved` entry, otherwise it is absent from the DOM. Finale: wordmark foil sweep, rose-petal burst on arrival, closing order button. Cursor-reactive refraction on collection cards for `full` tier with a fine pointer only.

- [ ] **Step 1: Write failing e2e:** with no approved quotes, `#quotes` is not in the DOM; the finale wordmark and CTA are visible after scrolling to the end; `lite` tier has no refraction attribute (`data-gl-refraction` absent).
- [ ] **Step 2: Run** `npx playwright test tests/e2e/experience-chapters.spec.ts --project=chromium`. Expected: FAIL on the new tests.
- [ ] **Step 3: Implement** the module and markup changes.
- [ ] **Step 4: Run** the file. Expected: PASS.
- [ ] **Step 5: Commit** `feat: prestige, finale and refraction`.

### Task 12: Arabic and RTL parity

**Files:**
- Create: `tests/e2e/experience-rtl.spec.ts`
- Modify: choreography modules and `src/styles/experience.css` as needed

**Interfaces:**
- Consumes: `ctx.dir`. Horizontal motion sign, mask origin, gallery direction and arch curve follow `dir`. Arabic uses the existing Arabic fonts; no letter spacing on Arabic text; words wrap by `splitWords` only.

- [ ] **Step 1: Write failing e2e** for `/ar/`: `html[dir=rtl]`; hero headline words each contain only whole Arabic words (join of word spans equals the source text); the first gallery card sits at the inline-start (right) edge; first hero word's initial x offset is positive (enters from the right); no horizontal overflow at 320, 390, 768, 1280 and 2560 px.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Fix** direction handling in the modules and CSS until the tests pass.
- [ ] **Step 4: Run** the file. Expected: PASS.
- [ ] **Step 5: Commit** `fix: RTL parity for homepage motion and layout`.

### Task 13: Content review mode and content brief

**Files:**
- Create: `src/components/home/ReviewPanel.astro`, `scripts/content-brief.mjs`, `docs/content-brief.md`, `tests/brief.test.mjs`
- Modify: `package.json` (script `brief`), `src/experience/index.ts`

**Interfaces:**
- Consumes: `placeholderFields()` and `menuItems`.
- Produces: `?review` on either homepage outlines every `[data-content-id]` with its id and a "client to supply" tag, and opens a floating checklist panel listing every placeholder id with a jump link and a copy-to-clipboard button; it works in every tier and has no effect without the query. `scripts/content-brief.mjs` (run with `--experimental-strip-types`) writes `docs/content-brief.md`: one table per section of ids, English demo text, Arabic demo text, suggested length, and where it appears; plus the menu confirmation table and the photography shot list (pink hero, product hero shots, interior, packaging flat-lay) with the open items from the design doc.

- [ ] **Step 1: Write failing tests:** `tests/brief.test.mjs` runs the script into a temp path and asserts that the output contains every id from `placeholderFields()` and every menu item name, and that the committed `docs/content-brief.md` equals a fresh generation. E2E: with `?review`, the panel lists the same count as `placeholderFields().length / 2` per locale and every outline has an id label; without the query neither exists.
- [ ] **Step 2: Run** `npm test` and the e2e. Expected: FAIL.
- [ ] **Step 3: Implement** the script, the panel and the query handling; run `npm run brief` and commit the generated file.
- [ ] **Step 4: Run** both. Expected: PASS.
- [ ] **Step 5: Commit** `feat: content review mode and generated client content brief`.

### Task 14: Budgets, accessibility, wow-factor acceptance, docs

**Files:**
- Create: `scripts/validate-budget.mjs`, `tests/e2e/experience-a11y.spec.ts`
- Modify: `package.json` (`validate:build` also runs the budget script), `docs/motion-contract.md`, `docs/b03-living-croissant.md`, `docs/b04-baking-story.md` (mark superseded), `README.md`

**Interfaces:**
- Produces: `validate-budget.mjs` fails when gzip of the JS referenced by the home page's first screen exceeds 120 kB, when any homepage `<img>` above the fold lacks `width` and `height`, or when `dist` contains remote script or font URLs.

- [ ] **Step 1: Write failing checks:** the budget script (run against the current `dist`); axe on `/` and `/ar/` in `full`, `css` and no-JavaScript states with no serious or critical violations; keyboard sweep reaches every interactive control with a visible focus ring; LCP under 2.5 s on Playwright's throttled mobile profile for the hero image.
- [ ] **Step 2: Run** `npm run build && npm run validate:build && npx playwright test tests/e2e/experience-a11y.spec.ts`. Expected: FAIL until budgets and fixes land.
- [ ] **Step 3: Fix** what the gates find; update the docs to point at the new design and mark the old motion contracts superseded.
- [ ] **Step 4: Wow-factor acceptance (manual, record in the PR):** on desktop Chromium confirm in order, with notes and a screen recording: the R-ball drop into the wordmark; hero depth parallax with rose grade; petals; each chapter scrubbing smoothly with the liquid transition; the pinned collection gallery; the finale foil sweep; no jank (about 60 fps on a mid-range laptop); the same pass on a phone and in `/ar/`. Anything that does not read as a wow gets a follow-up task before sign-off.
- [ ] **Step 5: Run the whole suite:** `npm test && npm run check && npm run build && npm run validate:build && npx playwright test --project=chromium`. Expected: all pass. Commit `chore: budgets, a11y gates and docs for homepage rebuild`.

---

## Self-review

- **Spec coverage:** shared OGL stage (Tasks 7, 8); Lenis and GSAP (5); preloader (6); pinned chapters (9); collection gallery and WhatsApp (10); prestige, finale (11); RTL (12); fallback tiers (4, 5, 3); budgets and a11y (14); content and flags (2, 13); real menu data (2); release gate on placeholders (global constraint plus content brief). Inner pages and audio are non-goals and appear nowhere.
- **Type consistency:** `Tier`, `TierConfig`, `Ctx`, `Teardown`, `GLStage`, `PlaneHandle` and `ScrollHandle` are defined once (Tasks 4, 5, 7) and used by name afterwards.
- **Proportion:** code appears only as signatures, test names and assertions.
- **Open item for the executor:** exact shader parameters, timings and easing are left to the builder within the budgets; the "wow" acceptance in Task 14 is a human review gate, not an automated test.
