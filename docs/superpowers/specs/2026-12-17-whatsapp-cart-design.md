# WhatsApp pickup cart — design

Status: awaiting approval (2026-12-17)

## Intent
Visitors to rosebakery.co collect items in a cart. When ready, one pre-filled WhatsApp message carries the whole order plus their details to the bakery. Staff confirm by replying in WhatsApp. The aim is a WhatsApp-integrated ordering system that costs nothing to run.

## Goals
- Add/remove items, change quantities, see a running total (OMR, excluding tax, matching the existing price note).
- Checkout asks for: name, pickup branch (Al Khuwair or Al Qurm), pickup time, optional note.
- One button opens `wa.me/<site.whatsapp>` with the order as a formatted message. The customer presses send.
- English and Arabic (RTL), matching the page locale.
- Cart survives page loads and reloads (browser storage), and works without the homepage WebGL layer.
- Zero running cost: static site on Cloudflare Workers Static Assets, no server, no database, no paid services.
- Expandable to option B (free order log) without rework.

## Non-goals
- Payments, checkout or delivery. Pickup only.
- Automatic sending or automatic replies (needs the paid/verified WhatsApp Business API).
- Accounts, order history, stock or opening-hours logic.
- Building the full catalogue page (it is still a draft page); it will reuse the same add-to-cart button later.

## Anti-goals
- Never let invented placeholder items be ordered: only items with `status: 'approved'` can enter a cart (existing rule in `whatsappOrder`). Until the client approves items, the cart stays unreachable and cards keep showing "soon".
- Never send customers' messages to a fake number: keep the single `site.whatsapp` value.
- No remote scripts or fonts; stay inside the first-screen JS budget (120 kB gzip) by loading the cart code lazily.

## Constraints
- Astro 5 static output, TypeScript, existing bilingual content files (`src/content/menu.ts`, `catalogue.ts`, `site.ts`).
- Opening hours are unconfirmed (`site.openingHours` is null), so pickup time cannot offer validated slots.
- Item quantity limit 1–99 per line, as in `whatsappOrder`.
- WhatsApp link length: a long order must still fit comfortably in a `wa.me` URL; cap lines or total quantity if needed.

## Approaches considered
- **A. Browser cart + pre-filled wa.me link (chosen).** Free, no backend. Orders live only in the WhatsApp chat.
- **B. A plus a free Cloudflare Worker/D1 order log.** Gives order records and numbers; adds a backend and spam handling. Deferred, but supported by the seam below.
- **C. WhatsApp Business API.** Auto-send and auto-replies, but needs Meta verification and can bill per conversation. Rejected: breaks "no charge".

## Design
**Pieces**
- `src/lib/cart.ts` — cart state (items keyed by slug, quantities), add/remove/set, totals, persistence in localStorage, pruning of items no longer approved or no longer on the menu. Pure logic, unit-tested with `node --test`.
- `src/lib/order.ts` — builds an `OrderDraft` (ref, locale, lines, total, customer name, branch, pickup, note) and formats the WhatsApp message for `en` and `ar`. Pure, unit-tested.
- Cart UI component(s): an add-to-cart button on each approved item card (replacing the single-item "order" link), a cart button with item count in the header/FAB area, and a slide-out cart panel with the checkout form. Accessible dialog (focus trap, Escape, labelled controls), RTL-aware.
- Cart code is loaded on first interaction so first-screen JS stays within budget.

**Order message (English example)**
```
Hello Rose Bakery! New pickup order RB-4F7K:
2 × Butter Croissant — OMR 2.400
1 × Rose Latte — OMR 2.000
Total: OMR 4.400 (excl. tax)
Name: Aisha
Branch: Al Qurm
Pickup: today 4:30 pm
Note: no nuts please
```
Arabic mirrors this with Arabic item names and labels.

**Expandability to B (the seam)**
- Submitting goes through one function, `submitOrder(draft)`, which today only builds and opens the WhatsApp link.
- `OrderDraft` already carries a client-generated short order ref, which appears in the message, so a future log can use the same reference.
- Later, B adds an optional `ORDER_ENDPOINT` setting: if set, `submitOrder` first POSTs the draft (fire-and-forget, never blocking WhatsApp if it fails) and then opens WhatsApp as before. A Cloudflare Worker + D1 sits behind that endpoint. No cart or message changes needed.

**Behaviour rules**
- Empty cart: checkout disabled. Name and branch required; pickup time defaults to "As soon as possible", with a free-text field to override (no slot validation because hours are unknown).
- If WhatsApp number is not configured, the checkout is disabled rather than linking anywhere.
- Prices are shown with the existing `formatOmr`; total shown with the "excluding tax" note.

## Calls made by me (not yet agreed — please check)
1. Message language follows the page language (Arabic page sends an Arabic message).
2. Pickup time is free text with an "As soon as possible" default, not time slots.
3. Order ref is a short random code like `RB-4F7K`, generated in the browser.
4. Cart is placed on the homepage collection rail now; the catalogue page reuses the component when built.
5. Cart storage is localStorage, kept per browser, with no expiry beyond pruning invalid items.

## Left to the builder
Visual styling within the existing design system, exact copy wording (EN/AR), panel animation and mobile layout, test breakdown (unit tests for cart/order, Playwright for the flow and accessibility).
