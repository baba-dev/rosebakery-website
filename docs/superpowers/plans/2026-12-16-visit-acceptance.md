# Visit experience acceptance record (2026-12-16)

Branch `claude/gracious-johnson-5uusqx`. Scope: static contact data with footer, finale and Visit page; brand guard test; per-page engine; Visit "Two doors" choreography; magnetic pull and finale link reveal; floating WhatsApp button motion.

## What was run
| Command | Result |
| --- | --- |
| `npm test` | 46 tests, 46 pass, 0 fail, 0 skipped |
| `npx astro check` | 0 errors, 0 warnings, 2 hints |
| `npm run build` | 12 pages built |
| `npm run validate:build` | route/scene/locale/indexing/asset gates, search metadata gate and budget gate all passed |
| `npx playwright test --project=chromium --trace off` (software WebGL) | Run 1: 108 passed, 1 failed. Run 2: 109 passed, 0 failed |

### The one e2e failure (flaky, not skipped)
Run 1: `experience-visit.spec.ts:361 fab is hidden at the top of the homepage and shown after the hero` failed at line 365 (`fabHidden` expected true, received false: computed `visibility` was not yet `hidden` although `data-fab="hidden"` was already set). Re-run alone 3 of 3 passed; the full suite re-run passed 109 of 109. Final review found this was a real product flash, not a test race: the button shipped visible, `fab.mount` set `data-fab="hidden"`, and the hidden rule faded opacity with a delayed visibility change, so it was briefly visible on every load of an engine page without a preloader. Fixed in the follow-up (the first application of `hidden` now skips the transition); the `fabHidden` assertions also poll, and a regression test samples the computed style as soon as `data-fab="hidden"` is set.

Cleanup in this commit: removed the unused `contactCopy` keys `visitTitle`, `visitLede`, `follow` (en and ar) after a grep found no use in src/, tests/ or scripts/.

## Visual pass
Screenshots of `/visit/` and `/ar/visit/` at 1280 and 390 wide through threshold, door one, door two and reach, from the built site via `astro preview` with a forced full-tier boot (software WebGL, so layout/colour/type only). At 1280 the engine booted `full` (pinned doors); at 390 it booted `lite` (stacked, no pin). Horizontal overflow (scrollWidth minus innerWidth) was 0 in all four combinations.

Findings:
- Pink: primary buttons, the awning in the placeholder door art, the WhatsApp finale heading and the floating WhatsApp button all use the #e9a3a9 family; ivory and dark ink surfaces sit beside them without clashing.
- Type: English headings are Bodoni Moda italic, body and eyebrow are Manrope. Arabic headings and body render in Noto Naskh / Noto Sans Arabic, right aligned, with the eyebrow, rule, buttons and hours line mirrored.
- Door two mirrors correctly: media left and text right in Arabic at 1280, mirrored arch curve at 390. English door two has media right.
- Threshold (hero) reads well on the bakery photograph at both widths; the nav switches to the menu button at 390.
- Finale: WhatsApp, Email, Instagram and Facebook link rows show with handles, in both languages; footer links, branch links and contact links are present.
- WhatsApp button: visible bottom-right (bottom-left in Arabic) in the door scenes; it is tucked away in the reach scene (not present in the reach screenshots).
- Observation, minor: at 1280 the floating button overlaps the placeholder label text ("Al Qurm . placeholder" in English, and the same area in Arabic) of the door art at the bottom corner of the media; harmless once real door images replace the placeholders, but worth a look.
- Observation, minor: in Arabic the footer "Rose Bakery" wordmark renders in a bold serif fallback (Times-like) rather than Bodoni Moda italic as in English. Worth deciding whether that is intended.
- Observation, minor: at 390 the finale image band has a dark empty strip beneath the contact rows before the footer, and at 1280 the last link rows sit close to the top of the band when scrolled to the bottom. Not an overflow; judge on a real phone.
- Outside scope, pre-existing: the homepage image bands (ArtDirectedPicture 124% overscan against height:100% at hero, fire and finale) were not changed by this work; the finale on `/visit/` reuses that component and shares the behaviour.

## Open items for a person to judge
- Frame rate and feel of the pinned doors, magnetic pull, link reveal and WhatsApp button motion on real hardware (this run used software WebGL).
- A real phone pass (touch, address bar resize, orientation change, back/forward cache).
- Native review of the Arabic copy.
- The door visuals are placeholder SVGs; real branch photography is needed.
- The client must rename the Google Business listings from Caesars Confectionery to Rose Bakery.
- Street addresses and opening hours are still unknown ("Opening hours to be confirmed" is shown).
- Product ordering remains gated on approved products.
- The site is still `noindex,nofollow` (draft); remove only on client go-live.
- Deferred minor review items from earlier tasks remain in the ledger for the final review.
