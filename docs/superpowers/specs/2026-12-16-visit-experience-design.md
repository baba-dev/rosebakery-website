# Visit experience: "Two doors" and choreographed contact motion

Status: awaiting approval (16 December 2026)

## Intent
Rose Bakery's client requires full-on, choreographed motion storytelling. The homepage delivers it; everything added for the client's contact details (Visit page, finale branch links, footer/contact block, floating WhatsApp button) is currently static markup and does not. The Visit page is where a visitor decides to walk in or message, so it should be the most cinematic page after the homepage. Goal: all new content moves with the same engine, tiers and art direction as the homepage.

## Goals
- Visit page (`/visit/`, `/ar/visit/`) is a scroll-choreographed story on the existing engine (Lenis, GSAP ScrollTrigger, shared OGL stage and petals).
- Homepage finale branch links and the floating WhatsApp button get matching choreographed motion.
- Static fallback for every tier is still a complete, designed page.

## Non-goals
- No new libraries, video, or real photography (branch visuals stay placeholder SVGs; the client will rework them).
- No change to homepage chapters, hero, collection, or preloader.
- No indexing, ordering, or pricing changes. Other draft pages stay as they are.

## Anti-goals (failure even if it "works")
- Generic stacked HTML/CSS blocks with fade-ins.
- Content hidden when JS or WebGL fails; layout shift; scroll hijacking beyond the pinned pattern the homepage already uses.
- Any motion that makes Get directions, WhatsApp or email hard to tap or reach by keyboard.

## Approaches considered
1. **Two doors (chosen).** Pinned scroll story, one scene per branch. Most cinematic; reuses homepage patterns (arch morph, liquid transition, word reveals, petals).
2. Diptych: two arches that part and expand on tap. Lighter on mobile, weaker story arc.
3. Reveals only: split text and staggers, no pinning or GL. Cheapest; closest to the generic result ruled out.

Engine wiring options: (a) **generalize `boot()` to per-page module sets (chosen)**; (b) duplicate a second boot for Visit (rejected: duplicates Lenis/GL lifecycle); (c) SPA route transitions (rejected: out of scope).

## The experience (desktop, full tier)
1. **Threshold.** Full-bleed scene, "Visit us" rises line by line through a mask (homepage hero pattern), eyebrow and scroll cue follow, petals drift.
2. **Door one (pinned).** An arch scales up and its top radius opens (homepage "dough" morph) with the Al Khuwair visual inside. The branch name rises word by word, a rule draws, a map-pin glyph draws itself (SVG stroke), "Get directions" and "View on map" settle in. Directions button pulls toward a fine pointer.
3. **Door two (pinned).** Mirrored composition. The first visual dissolves into the Al Qurm visual with the homepage liquid transition. Same copy choreography. The page background eases between the homepage ivory and cream.
4. **Reach us.** Dark closing scene with a petal burst on arrival (finale pattern). WhatsApp, email, Instagram and Facebook arrive as large editorial lines that cascade in; hover draws an underline; WhatsApp is the primary action. Footer follows.

**Mobile / coarse pointer (<768px):** same scenes stacked, no pinning, shorter scrubbed arch morph, batch reveals, no skew or magnetic pull.
**Tiers:** `full` and `lite` as above (lite: fewer petals, no distortion); `dom`: GSAP and Lenis without GL (arch and reveals still animate); `css` (reduced motion, save-data): static designed page with the same CSS-only entry reveals the homepage uses. Arabic mirrors direction; word splitting is on whitespace only, never letters.

## Other new content
- **Finale branch links:** reveal inside the existing finale arrival timeline (word rise, underline draw on hover, magnetic on fine pointers).
- **Floating WhatsApp button:** enters after the preloader finishes with a soft overshoot; appears only after the hero is scrolled past; label expands from the icon on hover/focus; one pulse ring after entrance; tucks away while the "Reach us" WhatsApp line is on screen. Pages without the engine show it statically.

## Constraints
- Astro static output, noindex, existing budget and validation gates, no new dependencies.
- Visit editorial copy goes into `homeContent` as flagged fields (en/ar parity test, content brief, release gate); functional labels stay in `contactCopy`. Arabic needs native review.
- Touch targets 44px, visible focus, axe a11y spec, `wa.me` appears only as the plain contact link (no product text).

## How (decided)
- `boot()` picks a module list from the page (`data-experience-page`: home or visit); the GL host becomes a `data-gl-host` attribute instead of the hard-coded `.home`.
- Visit page gets its own layout (immersive header like the homepage; nav links resolve to `/#section`; language switch preserves the `/visit/` route), choreography module `src/experience/choreography/visit.ts`, and a `fab.ts` module shared by all pages that carry the engine.

## Testing
- Unit: content parity and placeholder listing for the new fields; any pure helpers.
- Build validators: both Visit locales contain door markup, hooks, both map links, WhatsApp, email, socials, FAB.
- E2E: tier boot on `/visit/`, reduced-motion shows all content, RTL, 390px no horizontal overflow, FAB timing, axe.
- Manual wow acceptance on real hardware and phone (frame rate and "feel" cannot be judged in the cloud software renderer), recorded like the homepage acceptance.

## Left to the builder
Easing and scroll distances, pin-glyph path, final copy lines (proposed as placeholders), exact FAB thresholds.

## Calls I made (please check)
- Visit uses the existing generated scene plates for the threshold and closing scenes; branch visuals are the placeholder SVGs.
- The Visit page gets the immersive homepage header instead of the draft-page header.
- FAB hides while the page's own WhatsApp line is visible.
- No preloader on the Visit page; the threshold entrance is its own intro.
