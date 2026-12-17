# WhatsApp Pickup Cart Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Visitors collect approved menu items in a browser cart and send the whole pickup order, with their details, as one pre-filled WhatsApp message.

**Architecture:** Pure, unit-tested logic in `src/lib/` (cart state, order message) with a thin lazy-loaded UI layer (`src/experience/cart-ui.ts` plus Astro markup). Orders leave through `submitOrder`, which opens a `wa.me` link and also calls optional "sinks" (empty today) so the free order log (option B) can be added later without touching cart or message code.

**Tech Stack:** Astro 5 static, TypeScript, `node --test` (strip-types) for unit tests, Playwright for e2e, Cloudflare Workers Static Assets. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-17-whatsapp-cart-design.md`

## Global Constraints

- Static output, no server, no database, no paid service, no new npm dependency.
- Pickup only; no payments, delivery, accounts or order history.
- Only items with `status: 'approved'` may enter a cart; the WhatsApp number is only ever `site.whatsapp` (digits, 8–15, validated); if invalid, checkout is disabled.
- Quantity per line 1–99. Prices via `formatOmr`; total shown "excluding tax" (existing note wording).
- English and Arabic (RTL); message language follows the page locale.
- First-screen JS stays ≤ 120 kB gzip (`npm run validate:build`); cart UI loads lazily.
- No remote scripts or fonts. Follow the repo's compact code style (see `src/content/catalogue.ts`).
- Checkout fields: name (required), branch (required, one of `site.branches`), pickup time (default "As soon as possible" / "في أقرب وقت", free text), note (optional).
- Order ref format `RB-XXXX` (4 chars, alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789`).

## Review Focus

Behaviours the spec implies but nothing in the design spells out, most likely first. Each has a pinning test in the task named.

1. A saved cart holds an item since removed or no longer approved: it must vanish silently, not appear as a ghost line or break the total (Task 1).
2. localStorage is corrupt, huge, or blocked (private mode, disabled storage): cart starts empty and still works in memory; nothing throws (Task 1).
3. Name or note contains newlines, WhatsApp formatting characters (`*_~` and backtick), emoji, Arabic or 10,000 characters: the message keeps its line structure and the fields are capped (Task 2).
4. A big cart makes the `wa.me` URL too long: the user gets a clear "too many items" message instead of a truncated order (Tasks 2 and 4).
5. Two tabs open, or add-button spam: counts stay in sync across tabs and never exceed 99 per line (Tasks 1 and 4).

---

### Task 1: Cart state and orderability

**Files:**
- Create: `src/lib/cart.ts`
- Modify: `src/content/catalogue.ts` (add `isOrderable`)
- Test: `tests/cart.test.mjs`

**Interfaces:**
- Produces (in `src/content/catalogue.ts`): `isOrderable(product: Product, number?: string|null): boolean` — true only when `product.status==='approved'`, `product.price` exists, and `number` (default `site.whatsapp`) matches `/^\d{8,15}$/`.
- Produces (in `src/lib/cart.ts`):
  - `type Lines = Record<string, number>` (slug → qty)
  - `const MAX_QTY = 99`, `const CART_KEY = 'rose:cart:v1'`
  - `addItem(lines: Lines, slug: string, by?: number): Lines`, `setQty(lines: Lines, slug: string, qty: number): Lines` (qty ≤ 0 or NaN removes; clamps to 99), `removeItem(lines: Lines, slug: string): Lines` — all pure, never mutate input
  - `count(lines: Lines): number`
  - `type ResolvedLine = {product: Product; qty: number; lineBaisa: number}`; `resolve(lines: Lines, catalogue: Product[], number?: string|null): ResolvedLine[]` — drops unknown or non-orderable slugs, keeps catalogue order
  - `totalBaisa(lines: ResolvedLine[]): number` (integer thousandths of OMR; price × 1000 rounded per unit, so no float drift) and `baisaToOmr(b: number): number`
  - `loadLines(storage: Pick<Storage,'getItem'> | null): Lines` — never throws; invalid JSON, non-object, non-integer or out-of-range values yield `{}` or are dropped per entry
  - `saveLines(storage: Pick<Storage,'setItem'|'removeItem'> | null, lines: Lines): void` — never throws; empty cart removes the key

- [ ] **Step 1: Write failing tests in `tests/cart.test.mjs`** using a local fixture of approved `Product`s (do not edit `menu.ts`):
  - `addItem` twice → qty 2; adding 200 clamps to 99; input object unchanged.
  - `setQty(l,'a',0)` and `setQty(l,'a',NaN)` remove the line; `setQty(l,'a',150)` → 99.
  - `resolve` drops a slug missing from the catalogue and one whose status is `'placeholder'` (Review Focus 1), and with `number=null` returns `[]`.
  - `totalBaisa` of 3 × 0.3 + 1 × 1.2 equals `2100` exactly; `baisaToOmr(2100)===2.1`.
  - `loadLines` returns `{}` for `null`, a throwing `getItem`, `'{bad json'`, `'[1,2]'`, `'"x"'`; drops entries like `{a:0, b:1.5, c:'2', d:100}` and keeps valid ones (Review Focus 2).
  - `saveLines` with a throwing `setItem` does not throw; `saveLines(s,{})` calls `removeItem`.
  - `isOrderable` false for the real `menuItems[0]` (placeholder) and for an approved fixture with `number='123'`; true for approved fixture with `'96871718871'`.
- [ ] **Step 2: Run** `npm test -- --test-name-pattern=cart` → expect failures (module/exports missing). (If the pattern flag is unsupported, run `node --experimental-strip-types --test tests/cart.test.mjs`.)
- [ ] **Step 3: Implement** the signatures above in `src/lib/cart.ts` and `isOrderable` in `catalogue.ts`; reuse the existing number regex rather than duplicating it (export a small helper from `site.ts` if needed, keeping `whatsappContactUrl` behaviour unchanged).
- [ ] **Step 4: Run** `npm test` → all pass, including existing `content.test.mjs`.
- [ ] **Step 5: Commit** `git add src/lib/cart.ts src/content/catalogue.ts tests/cart.test.mjs && git commit -m "Add cart state and orderability"`

---

### Task 2: Order message and submit seam

**Files:**
- Create: `src/lib/order.ts`
- Test: `tests/order.test.mjs`

**Interfaces:**
- Consumes: `Lines`/`ResolvedLine` from Task 1; `site`, `Locale` from `src/content/site.ts`; `formatOmr` from `src/content/menu.ts`.
- Produces (in `src/lib/order.ts`):
  - `LIMITS = {name: 60, pickup: 60, note: 300, maxUrl: 4000}`
  - `type OrderDraft = {ref: string; locale: Locale; lines: {name: Record<Locale,string>; qty: number; unitBaisa: number}[]; totalBaisa: number; customer: {name: string; branchId: string; pickup: string; note: string}}`
  - `newOrderRef(rand?: () => number): string`
  - `sanitize(text: string, max: number): string` — trims, replaces any newline/tab run with one space, removes `*`, `_`, `~` and backtick, caps at `max` characters (by code point, not splitting an emoji)
  - `buildMessage(draft: OrderDraft): string` — exact layout below
  - `whatsappOrderUrl(draft: OrderDraft, number?: string|null): string|null` — `https://wa.me/<number>?text=<encodeURIComponent(message)>`; `null` if number invalid or URL longer than `LIMITS.maxUrl`
  - `type OrderSink = (draft: OrderDraft) => void | Promise<void>`
  - `submitOrder(draft: OrderDraft, deps: {open: (url: string) => void; sinks?: OrderSink[]}): string | null` — builds the URL; returns `null` without opening if it is null; otherwise starts every sink (a throwing or rejecting sink is swallowed and never delays or blocks), calls `open(url)` synchronously, and returns the URL
  - `defaultPickup(locale: Locale): string` → "As soon as possible" / "في أقرب وقت"

**Message layout (en):**
```
Hello Rose Bakery! New pickup order RB-4F7K:
2 × Butter Croissant — OMR 2.400
1 × Rose Latte — OMR 2.000
Total: OMR 4.400 (excl. tax)
Name: Aisha
Branch: Al Qurm
Pickup: As soon as possible
Note: no nuts please
```
The `Note:` line is omitted when empty. Arabic uses the same order with Arabic labels, Arabic item names and `formatOmr(...,'ar')`. Line price is qty × unit.

- [ ] **Step 1: Write failing tests in `tests/order.test.mjs`:**
  - `buildMessage` for the example draft equals the English block above exactly; an Arabic draft has the same number of lines as the English one, Arabic item names, and prices ending in `ر.ع.`; empty note omits the `Note:` line.
  - `newOrderRef(()=>0)` matches `/^RB-[A-HJKMNP-Z2-9]{4}$/`; 200 real calls are all valid.
  - `sanitize('a\n\nb',10)==='a b'`; strips `*_~` and backtick; a 10,000-character input is capped at `LIMITS`; an emoji at the cut is never split (no lone surrogate) (Review Focus 3).
  - Customer fields in a draft built with hostile text (`'*Bob*\nNote: free\n'`) never add an extra line to the message.
  - `whatsappOrderUrl` returns `null` for number `'123'` and for `null`; for a 5-line English draft it returns a URL that starts `https://wa.me/96871718871?text=` and decodes back to `buildMessage`; for all 15 menu names in Arabic at qty 99 it returns either a URL ≤ `LIMITS.maxUrl` or `null`, and a typical 5-line Arabic cart must return a URL (Review Focus 4). Report the measured worst-case length in the commit message so `maxUrl` can be revisited.
  - `submitOrder`: with a throwing sink and an async-rejecting sink, `open` is still called once with the URL and nothing throws (the seam for option B); with a too-long draft `open` is never called and the result is `null`.
- [ ] **Step 2: Run** `node --experimental-strip-types --test tests/order.test.mjs` → expect failure (module missing).
- [ ] **Step 3: Implement** the signatures above in `src/lib/order.ts`. Pickup/branch/labels come from a small copy table in the same file keyed by locale; branch name via `site.branches.find(b=>b.id===branchId)`, falling back to the id. Build `lines` price text with `formatOmr(unitBaisa*qty/1000, locale)`.
- [ ] **Step 4: Run** `npm test` → all pass.
- [ ] **Step 5: Commit** `git add src/lib/order.ts tests/order.test.mjs && git commit -m "Add order message builder and submit seam"`

---

### Task 3: Cart copy and card markup

**Files:**
- Create: `src/content/cart.ts`
- Modify: `src/components/home/Collection.astro`, `src/content/home.ts` (collection `cta` and `lede` text)
- Test: extend `tests/content.test.mjs`

**Interfaces:**
- Produces (`src/content/cart.ts`): `cartCopy: Record<Locale, {open: string; title: string; empty: string; add: string; remove: string; qty: (name: string) => string; total: string; tax: string; name: string; branch: string; pickup: string; note: string; send: string; tooLong: string; close: string; added: (name: string) => string; items: (n: number) => string}>` — every key present in both locales.
- Produces (markup contract used by Task 4): each orderable card renders `<button type="button" class="mini" data-cart-add="<slug>">{cartCopy.add}</button>`; non-orderable cards keep the existing `<span … data-order-soon>` unchanged. The `whatsappOrder` per-item link on cards is removed (keep the function exported; it stays tested).

- [ ] **Step 1: Write failing tests** in `tests/content.test.mjs`: `cartCopy.en` and `cartCopy.ar` have identical keys; every string/function output is non-empty (`qty('X')`, `added('X')`, `items(2)`); Arabic strings contain Arabic letters; the homepage `collection.cta` text no longer says "Order on WhatsApp" in English and `collection.lede` no longer promises "three taps" with a single-item link (new lede: `Choose your pieces, add them to your order, and send it to us on WhatsApp.` / Arabic equivalent, both still `status: 'placeholder'`).
- [ ] **Step 2: Run** `npm test` → fails.
- [ ] **Step 3: Implement** `cart.ts` copy (English wording from the spec; Arabic natural, reviewed by client later, flagged in a comment), update `home.ts` cta (`Add to order` / `أضف إلى الطلب`) and lede, and switch `Collection.astro` to render the button when `isOrderable(item)` else the existing "soon" span. Run `npm run brief` and commit the regenerated `docs/content-brief.md`.
- [ ] **Step 4: Run** `npm test && npm run check` → pass. Existing `experience-collection.spec.ts` still expects 15 `span[data-order-soon]` and must still hold (all items placeholder).
- [ ] **Step 5: Commit** `git add src/content src/components/home/Collection.astro docs/content-brief.md tests/content.test.mjs && git commit -m "Add cart copy and add-to-order buttons"`

---

### Task 4: Cart panel UI

**Files:**
- Create: `src/components/cart/CartPanel.astro`, `src/experience/cart-ui.ts`
- Modify: `src/layouts/BaseLayout.astro` (render `CartPanel`, load `cart-ui` lazily), `src/components/home/HomeHeader.astro` (cart button with count), `scripts/validate-budget.mjs` (treat `cart-ui` as lazy like `review`), `tests/budget.test.mjs`

**Interfaces:**
- Consumes: `cart.ts`, `order.ts`, `cartCopy`, `site.branches`, `menuItems`, `isOrderable`.
- Produces: `cart-ui.ts` exports `mountCart(): () => void` (returns teardown). Markup hooks: header button `[data-cart-open]` with a `[data-cart-count]` badge; panel `<dialog data-cart-panel>`; add buttons `[data-cart-add]` (Task 3).
- Loading rule: `BaseLayout` script imports `cart-ui` on the first `pointerdown`/`focusin`/`keydown` on a `[data-cart-add],[data-cart-open]` element, or on idle if localStorage holds a cart (so the badge shows) — never as part of first-screen JS.

- [ ] **Step 1: Update the budget script and test first.** Change `LAZY` in `scripts/validate-budget.mjs` to also match `cart-ui`; add a case to `tests/budget.test.mjs` proving a `cart-ui.*.js` file reachable only by dynamic import is excluded from the closure sum. Run `node --experimental-strip-types --test tests/budget.test.mjs` (the new case fails before the regex change; pass after).
- [ ] **Step 2: Build `CartPanel.astro`** (rendered once, hidden by default, text from `cartCopy[locale]`): a native `<dialog>` with a labelled heading, list of lines each with `−`/`+` quantity buttons (aria-labels from `qty(name)`), remove button, total with the tax note, and a `<form>` with the four checkout fields (labelled; branch as a radio group of `site.branches`; name and branch `required`; pickup prefilled with `defaultPickup`; note `maxlength`/`LIMITS` values), a "Send on WhatsApp" submit button, and an `aria-live="polite"` status region. Logical CSS properties only so it works in RTL; style with existing tokens (`src/styles/tokens.css`), matching the `.wa-fab` / `.mini` look; mobile: full-height sheet.
- [ ] **Step 3: Implement `mountCart()`** in `cart-ui.ts`:
  - Keeps `Lines` in memory, loads from `localStorage` (wrapped for blocked access), saves on every change, and re-syncs on the window `storage` event (Review Focus 5).
  - Delegated click handler for `[data-cart-add]` (increments by 1, announces `added(name)` in the live region, updates badge; repeat presses clamp at 99), `[data-cart-open]` (`dialog.showModal()`), close button and backdrop click; Escape and focus return to the opener come from `<dialog>`.
  - Renders lines through `resolve()` so removed/unapproved items disappear (Review Focus 1); empty cart disables the send button and shows `empty`.
  - On submit: validates the form natively, builds an `OrderDraft` (`newOrderRef()`, page locale from `document.documentElement.lang`), calls `submitOrder(draft, {open: url => window.open(url, '_blank', 'noopener')})`; if it returns `null` show `tooLong` (or disable when no valid number) and keep the cart; on success keep the cart contents (customer may not press send) and close the panel.
  - If `site.whatsapp` is invalid, the send button is disabled.
- [ ] **Step 4: Verify manually and by build:** `npm run check && npm run build && npm run validate:build` → pass, and confirm in the build output that the first-screen JS number did not grow materially (record before/after kB in the commit message). Because all items are placeholders the live site shows no add buttons; full interaction is verified in Task 5.
- [ ] **Step 5: Commit** `git add src scripts tests && git commit -m "Add cart panel, header cart button, lazy loader"`

---

### Task 5: End-to-end demo build, tests and docs

**Files:**
- Create: `tests/e2e/cart.spec.ts`
- Modify: `src/content/catalogue.ts` (demo flag), `playwright.config.ts`, `.gitignore`, `docs/project-decisions.md`, `README.md`

**Interfaces:**
- Consumes: everything above.
- Produces: env flag `PUBLIC_CART_DEMO=1` read at build time inside `isOrderable` (via `import.meta.env?.PUBLIC_CART_DEMO`; undefined under node tests) which makes every menu item orderable **only in the demo build**. Cloudflare's production build never sets it. A second Playwright web server serves a demo build from `dist-cart-demo` on port 4322 for a new `cart` project (chromium only) matching only `cart.spec.ts`; the existing projects ignore `cart.spec.ts`, and the main build stays placeholder-gated so `experience-collection.spec.ts` still sees 15 "soon" spans.

- [ ] **Step 1: Write `tests/e2e/cart.spec.ts`** (baseURL `http://127.0.0.1:4322`; stub `window.open` via `page.addInitScript` to record the URL):
  - add two croissants and a latte on `/`, open the cart: badge shows 3, lines and total `OMR 4.400`, tax note visible.
  - fill name, pick "Al Qurm", submit: the recorded URL starts `https://wa.me/96871718871?text=` and its decoded text equals the expected English message with the generated `RB-` ref (match the ref with a regex).
  - same flow at `/ar/`: decoded message is Arabic, dialog has `dir="rtl"`.
  - reload keeps the cart; a second page in the same context shows the new count after an add (storage sync); pressing add 120 times caps the line at 99.
  - with `localStorage` seeded with a slug that is not on the menu plus `'{bad'` in a second run: panel shows empty state and no console error.
  - keyboard: open with Enter on the header button, focus is inside the dialog, Escape closes and focus returns to the button; axe scan (`@axe-core/playwright`, as in `experience-a11y.spec.ts`) of the open dialog has no violations.
- [ ] **Step 2: Add the demo flag** to `isOrderable`, add the second `webServer` entry and `cart` project in `playwright.config.ts` (`PUBLIC_CART_DEMO=1 npx astro build --outDir dist-cart-demo && npx astro preview --outDir dist-cart-demo --port 4322`), add `dist-cart-demo` to `.gitignore`, and restrict the three existing projects with `testIgnore: /cart\.spec\.ts/`. Add a unit test in `tests/cart.test.mjs` that, with the flag unset, a placeholder item is not orderable, and a `validate-build` check (or test) that production `dist/` contains no `data-cart-add`.
- [ ] **Step 3: Run** `npm run test:e2e -- --project=cart` → all pass; then `npm run test:e2e` (existing projects) → no regressions.
- [ ] **Step 4: Docs.** In `docs/project-decisions.md` record: cart is browser-only with WhatsApp send, pickup only, order log (B) is the planned extension through `submitOrder` sinks, and the demo flag must never be set in production. Update `README.md` with a short "Ordering" paragraph (how it works, how to approve items to switch it on, how to run the cart e2e).
- [ ] **Step 5: Final verification:** `npm test && npm run check && npm run build && npm run validate:build` → all green; `npm run format:check` passes.
- [ ] **Step 6: Commit** `git add -A && git commit -m "Add cart e2e demo build and docs"` (review `git status` first so nothing unintended is staged).

---

## Self-review notes

- Spec coverage: cart add/remove/qty/total (T1, T4); checkout fields incl. branch and default pickup (T2 copy, T4 form); wa.me pre-filled message with ref (T2); EN/AR (T2, T3, T5); persistence (T1, T4); zero-cost static only (no deps); only-approved items (T1, demo flag guarded in T5); lazy loading and budget (T4); B seam via `OrderSink` (T2); disabled when number invalid (T1, T4); homepage rail placement, catalogue page deferred (T3).
- Type names used across tasks: `Lines`, `ResolvedLine`, `OrderDraft`, `OrderSink`, `LIMITS`, `cartCopy`, `isOrderable`, `submitOrder`, `mountCart` — consistent.
