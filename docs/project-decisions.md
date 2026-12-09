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
- Placeholder copy is editable; never publish fabricated location, hours, prices or contact details as facts.

## Routes (proposed)
English: /, /our-story/, /the-bakery/, /our-craft/, /catalogue/, /visit/. Arabic counterparts under /ar/. Catalogue detail routes /catalogue/[slug]/. Privacy and legal content pending actual business details.

## Release gates
CI, visual comparison, Arabic layout, accessibility, reduced motion, media performance, validated contact data, static hosting, HTTPS and DNS verification. Remove noindex only after launch approval.
